
import { getPool, sql } from '../config/db.js';
import { calculateCosting } from '../services/costingCalculator.js';

// ======================================================
// COMMON HELPERS
// ======================================================

const number = (value) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const round = (value) =>
  Math.round((number(value) + Number.EPSILON) * 100) / 100;

const getId = (value) => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const sendSuccess = (res, message, data = null, status = 200) => {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
};

const validateId = (value, name = 'ID') => {
  const id = getId(value);

  if (!id) {
    const error = new Error(`Invalid ${name}.`);
    error.statusCode = 400;
    throw error;
  }

  return id;
};

const getCostingHeader = async (pool, costingId) => {
  const result = await pool.request()
    .input('costingId', sql.BigInt, costingId)
    .query(`
      SELECT
        h.*,
        s.style_code,
        s.style_name,
        b.buyer_code,
        b.buyer_name,
        c.currency_name,
        l.location_name
      FROM dbo.costing_headers h
      LEFT JOIN dbo.styles s ON s.style_id = h.style_id
      LEFT JOIN dbo.buyers b ON b.buyer_id = h.buyer_id
      LEFT JOIN dbo.currencies c ON c.currency_id = h.currency_id
      LEFT JOIN dbo.locations l ON l.location_id = h.location_id
      WHERE h.costing_id = @costingId
    `);

  return result.recordset[0] || null;
};

const loadCosting = async (pool, costingId) => {
  const header = await getCostingHeader(pool, costingId);

  if (!header) return null;

  const [materialsResult, labourResult, chargesResult, historyResult, packingResult] =
    await Promise.all([
      pool.request()
        .input('costingId', sql.BigInt, costingId)
        .query(`
          SELECT *
          FROM dbo.costing_materials
          WHERE costing_id = @costingId
          ORDER BY costing_material_id
        `),

      pool.request()
        .input('costingId', sql.BigInt, costingId)
        .query(`
          SELECT *
          FROM dbo.costing_labour
          WHERE costing_id = @costingId
          ORDER BY costing_labour_id
        `),

      pool.request()
        .input('costingId', sql.BigInt, costingId)
        .query(`
          SELECT TOP 1 *
          FROM dbo.costing_charges
          WHERE costing_id = @costingId
          ORDER BY charge_id DESC
        `),

      pool.request()
        .input('costingId', sql.BigInt, costingId)
        .query(`
          SELECT *
          FROM dbo.costing_approval_history
          WHERE costing_id = @costingId
          ORDER BY action_date DESC, approval_id DESC
        `),

      pool.request()
        .input('costingId', sql.BigInt, costingId)
        .query(`
          SELECT * FROM dbo.costing_packing_items
          WHERE costing_id = @costingId
          ORDER BY packing_item_id
        `),
    ]);

  return {
    ...header,
    materials: materialsResult.recordset,
    labour: labourResult.recordset,
    charges: chargesResult.recordset[0] || {},
    approvalHistory: historyResult.recordset,
    packingItems: packingResult.recordset,
  };
};

const ensureCostingExists = async (pool, costingId) => {
  const result = await pool.request()
    .input('costingId', sql.BigInt, costingId)
    .query(`
      SELECT costing_id
      FROM dbo.costing_headers
      WHERE costing_id = @costingId
    `);

  if (!result.recordset.length) {
    const error = new Error('Costing record not found.');
    error.statusCode = 404;
    throw error;
  }
};

// ======================================================
// 1. LIST COSTINGS
// GET /api/costing
// ======================================================

export const listCostings = async (req, res) => {
  const pool = await getPool();

  const result = await pool.request().query(`
    SELECT
      h.*,
      s.style_code,
      s.style_name,
      b.buyer_code,
      b.buyer_name,
      c.currency_name,
      l.location_name
    FROM dbo.costing_headers h
    LEFT JOIN dbo.styles s ON s.style_id = h.style_id
    LEFT JOIN dbo.buyers b ON b.buyer_id = h.buyer_id
    LEFT JOIN dbo.currencies c ON c.currency_id = h.currency_id
    LEFT JOIN dbo.locations l ON l.location_id = h.location_id
    ORDER BY h.created_at DESC, h.costing_id DESC
  `);

  return sendSuccess(
    res,
    'Costing records fetched successfully.',
    result.recordset
  );
};

// ======================================================
// 2. GET SINGLE COSTING
// GET /api/costing/:id
// ======================================================

export const getCosting = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();

  const costing = await loadCosting(pool, costingId);

  if (!costing) {
    return sendSuccess(res, 'Costing record not found.', null, 404);
  }

  return sendSuccess(res, 'Costing fetched successfully.', costing);
};

// ======================================================
// 3. CREATE COSTING
// POST /api/costing
// ======================================================

export const createCosting = async (req, res) => {
  const pool = await getPool();
  const body = req.body || {};

  const costingNo = String(body.costing_no || `CST-${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}`).trim();
  if (!costingNo) {
    const error = new Error('Costing number is required.');
    error.statusCode = 400;
    throw error;
  }

  const transaction = new sql.Transaction(pool);

  await transaction.begin();

  try {
    const request = new sql.Request(transaction);

    const result = await request
      .input('costingNo', sql.NVarChar(40), costingNo)
      .input('styleId', sql.BigInt, body.style_id || null)
      .input('buyerId', sql.Int, body.buyer_id || null)
      .input('currencyId', sql.Int, body.currency_id || null)
      .input('locationId', sql.Int, body.location_id || null)
      .input('buyerStyleNo', sql.NVarChar(100), body.buyer_style_no || null)
      .input('costingType', sql.NVarChar(40), body.costing_type || 'FOB')
      .input('costingDate', sql.Date, body.costing_date || new Date())
      .input('orderQuantity', sql.Decimal(18, 4), number(body.order_quantity))
      .input('commissionPercent', sql.Decimal(9, 4), number(body.commission_percent))
      .input('conversionRate', sql.Decimal(18, 6), number(body.conversion_rate) || 1)
      .input('weightKg', sql.Decimal(18, 4), number(body.weight_kg))
      .input('freightRatePerKg', sql.Decimal(18, 4), number(body.freight_rate_per_kg))
      .input('dispatchMode', sql.NVarChar(30), body.dispatch_mode || 'Air')
      .input('colour', sql.NVarChar(100), body.colour || null)
      .input('leather', sql.NVarChar(180), body.leather || null)
      .input('technicalRemark', sql.NVarChar(1000), body.technical_remark || null)
      .input('remarks', sql.NVarChar(1000), body.remarks || null)
      .input('createdBy', sql.NVarChar(100), body.created_by || null)
      .query(`
        INSERT INTO dbo.costing_headers (
          costing_no,
          style_id,
          buyer_id,
          currency_id,
          location_id,
          buyer_style_no,
          costing_type,
          costing_date,
          order_quantity,
          commission_percent,
          conversion_rate,
          weight_kg,
          freight_rate_per_kg,
          dispatch_mode,
          colour,
          leather,
          technical_remark,
          remarks,
          created_by,
          approval_status,
          created_at
        )
        OUTPUT INSERTED.costing_id
        VALUES (
          @costingNo,
          @styleId,
          @buyerId,
          @currencyId,
          @locationId,
          @buyerStyleNo,
          @costingType,
          @costingDate,
          @orderQuantity,
          @commissionPercent,
          @conversionRate,
          @weightKg,
          @freightRatePerKg,
          @dispatchMode,
          @colour,
          @leather,
          @technicalRemark,
          @remarks,
          @createdBy,
          'Draft',
          SYSDATETIME()
        )
      `);

    const costingId = result.recordset[0].costing_id;

    await new sql.Request(transaction)
      .input('costingId', sql.BigInt, costingId)
      .query(`
        INSERT INTO dbo.costing_charges (costing_id)
        VALUES (@costingId)
      `);

    await transaction.commit();

    const costing = await loadCosting(pool, costingId);

    return sendSuccess(
      res,
      'Costing created successfully.',
      costing,
      201
    );
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

// ======================================================
// 4. UPDATE COSTING HEADER
// PUT /api/costing/:id
// ======================================================

export const updateCosting = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();
  const body = req.body || {};

  await ensureCostingExists(pool, costingId);

  await pool.request()
    .input('costingId', sql.BigInt, costingId)
    .input('styleId', sql.BigInt, body.style_id ?? null)
    .input('buyerId', sql.Int, body.buyer_id ?? null)
    .input('currencyId', sql.Int, body.currency_id ?? null)
    .input('locationId', sql.Int, body.location_id ?? null)
    .input('buyerStyleNo', sql.NVarChar(100), body.buyer_style_no ?? null)
    .input('costingType', sql.NVarChar(40), body.costing_type ?? 'FOB')
    .input('costingDate', sql.Date, body.costing_date ?? null)
    .input('orderQuantity', sql.Decimal(18, 4), number(body.order_quantity))
    .input('commissionPercent', sql.Decimal(9, 4), number(body.commission_percent))
    .input('conversionRate', sql.Decimal(18, 6), number(body.conversion_rate) || 1)
    .input('weightKg', sql.Decimal(18, 4), number(body.weight_kg))
    .input('freightRatePerKg', sql.Decimal(18, 4), number(body.freight_rate_per_kg))
    .input('dispatchMode', sql.NVarChar(30), body.dispatch_mode || 'Air')
    .input('colour', sql.NVarChar(100), body.colour || null)
    .input('leather', sql.NVarChar(180), body.leather || null)
    .input('technicalRemark', sql.NVarChar(1000), body.technical_remark || null)
    .input('remarks', sql.NVarChar(1000), body.remarks ?? null)
    .input('updatedBy', sql.NVarChar(100), body.updated_by ?? null)
    .query(`
      UPDATE dbo.costing_headers
      SET
        style_id = @styleId,
        buyer_id = @buyerId,
        currency_id = @currencyId,
        location_id = @locationId,
        buyer_style_no = @buyerStyleNo,
        costing_type = @costingType,
        costing_date = COALESCE(@costingDate, costing_date),
        order_quantity = @orderQuantity,
        commission_percent = @commissionPercent,
        conversion_rate = @conversionRate,
        weight_kg = @weightKg,
        freight_rate_per_kg = @freightRatePerKg,
        dispatch_mode = @dispatchMode,
        colour = @colour,
        leather = @leather,
        technical_remark = @technicalRemark,
        remarks = @remarks,
        updated_by = @updatedBy,
        updated_at = SYSDATETIME()
      WHERE costing_id = @costingId
    `);

  const costing = await loadCosting(pool, costingId);

  return sendSuccess(res, 'Costing updated successfully.', costing);
};

// ======================================================
// 5. DELETE COSTING
// DELETE /api/costing/:id
// ======================================================

export const deleteCosting = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();

  const transaction = new sql.Transaction(pool);

  await transaction.begin();

  try {
    await new sql.Request(transaction)
      .input('costingId', sql.BigInt, costingId)
      .query(`
        IF NOT EXISTS (
          SELECT 1 FROM dbo.costing_headers
          WHERE costing_id = @costingId
        )
        BEGIN
          THROW 50001, 'Costing record not found.', 1;
        END;

        DELETE FROM dbo.costing_approval_history
        WHERE costing_id = @costingId;

        DELETE FROM dbo.costing_materials
        WHERE costing_id = @costingId;

        DELETE FROM dbo.costing_labour
        WHERE costing_id = @costingId;

        DELETE FROM dbo.costing_charges
        WHERE costing_id = @costingId;

        DELETE FROM dbo.costing_headers
        WHERE costing_id = @costingId;
      `);

    await transaction.commit();

    return sendSuccess(res, 'Costing deleted successfully.');
  } catch (error) {
    await transaction.rollback();

    if (error.number === 50001) {
      error.statusCode = 404;
    }

    throw error;
  }
};

// ======================================================
// 6. ADD MATERIAL
// POST /api/costing/:id/materials
// ======================================================

export const addMaterial = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();
  const body = req.body || {};

  await ensureCostingExists(pool, costingId);

  if (!body.item_code || !body.item_name) {
    const error = new Error('Item code and item name are required.');
    error.statusCode = 400;
    throw error;
  }

  const quantity = number(body.quantity);
  const rate = number(body.rate);
  const amount = round(quantity * rate);

  const result = await pool.request()
    .input('costingId', sql.BigInt, costingId)
    .input('materialId', sql.BigInt, body.material_id || null)
    .input('itemCode', sql.NVarChar(40), body.item_code)
    .input('itemName', sql.NVarChar(180), body.item_name)
    .input('hsnCode', sql.NVarChar(30), body.hsn_code || null)
    .input('specification', sql.NVarChar(500), body.specification || null)
    .input('measurementData', sql.NVarChar(sql.MAX), body.measurement_data ? JSON.stringify(body.measurement_data) : null)
    .input('uom', sql.NVarChar(30), body.uom || null)
    .input('quantity', sql.Decimal(18, 4), quantity)
    .input('rate', sql.Decimal(18, 4), rate)
    .input('wastagePercent', sql.Decimal(9, 4), number(body.wastage_percent))
    .input('amount', sql.Decimal(18, 2), amount)
    .query(`
      INSERT INTO dbo.costing_materials (
        costing_id,
        material_id,
        item_code,
        item_name,
        hsn_code,
        specification,
        measurement_data,
        uom,
        quantity,
        rate,
        wastage_percent,
        amount
      )
      OUTPUT INSERTED.*
      VALUES (
        @costingId,
        @materialId,
        @itemCode,
        @itemName,
        @hsnCode,
        @specification,
        @measurementData,
        @uom,
        @quantity,
        @rate,
        @wastagePercent,
        @amount
      )
    `);

  return sendSuccess(
    res,
    'Material added successfully.',
    result.recordset[0],
    201
  );
};

// ======================================================
// 7. UPDATE MATERIAL
// PUT /api/costing/:id/materials/:materialId
// ======================================================

export const updateMaterial = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const materialRowId = validateId(req.params.materialId, 'material row ID');
  const pool = await getPool();
  const body = req.body || {};

  const quantity = number(body.quantity);
  const rate = number(body.rate);
  const amount = round(quantity * rate);

  const result = await pool.request()
    .input('costingId', sql.BigInt, costingId)
    .input('rowId', sql.BigInt, materialRowId)
    .input('materialId', sql.BigInt, body.material_id || null)
    .input('itemCode', sql.NVarChar(40), body.item_code)
    .input('itemName', sql.NVarChar(180), body.item_name)
    .input('hsnCode', sql.NVarChar(30), body.hsn_code || null)
    .input('specification', sql.NVarChar(500), body.specification || null)
    .input('measurementData', sql.NVarChar(sql.MAX), body.measurement_data ? JSON.stringify(body.measurement_data) : null)
    .input('uom', sql.NVarChar(30), body.uom || null)
    .input('quantity', sql.Decimal(18, 4), quantity)
    .input('rate', sql.Decimal(18, 4), rate)
    .input('wastagePercent', sql.Decimal(9, 4), number(body.wastage_percent))
    .input('amount', sql.Decimal(18, 2), amount)
    .query(`
      UPDATE dbo.costing_materials
      SET
        material_id = @materialId,
        item_code = @itemCode,
        item_name = @itemName,
        hsn_code = @hsnCode,
        specification = @specification,
        measurement_data = @measurementData,
        uom = @uom,
        quantity = @quantity,
        rate = @rate,
        wastage_percent = @wastagePercent,
        amount = @amount
      OUTPUT INSERTED.*
      WHERE costing_material_id = @rowId
        AND costing_id = @costingId
    `);

  if (!result.recordset.length) {
    return sendSuccess(res, 'Costing material not found.', null, 404);
  }

  return sendSuccess(
    res,
    'Material updated successfully.',
    result.recordset[0]
  );
};

// ======================================================
// 8. DELETE MATERIAL
// DELETE /api/costing/:id/materials/:materialId
// ======================================================

export const deleteMaterial = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const materialRowId = validateId(req.params.materialId, 'material row ID');
  const pool = await getPool();

  const result = await pool.request()
    .input('costingId', sql.BigInt, costingId)
    .input('rowId', sql.BigInt, materialRowId)
    .query(`
      DELETE FROM dbo.costing_materials
      WHERE costing_material_id = @rowId
        AND costing_id = @costingId
    `);

  if (!result.rowsAffected[0]) {
    return sendSuccess(res, 'Costing material not found.', null, 404);
  }

  return sendSuccess(res, 'Material deleted successfully.');
};

// ======================================================
// SAVE PACKING ITEMS
// PUT /api/costing/:id/packing-items
// ======================================================
export const savePackingItems = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();
  const rows = Array.isArray(req.body) ? req.body : req.body?.items || [];
  if (!Array.isArray(rows)) {
    const error = new Error('Packing items must be an array.'); error.statusCode = 400; throw error;
  }
  const transaction = new sql.Transaction(pool);
  await transaction.begin();
  try {
    await new sql.Request(transaction).input('costingId', sql.BigInt, costingId).query(`
      IF NOT EXISTS (SELECT 1 FROM dbo.costing_headers WHERE costing_id = @costingId)
        THROW 50001, 'Costing record not found.', 1;
      DELETE FROM dbo.costing_packing_items WHERE costing_id = @costingId;
    `);
    for (const row of rows) {
      if (!row.item_code || !row.item_name) continue;
      const qty = number(row.quantity);
      const rate = number(row.rate);
      await new sql.Request(transaction)
        .input('costingId', sql.BigInt, costingId)
        .input('itemCode', sql.NVarChar(40), row.item_code)
        .input('itemName', sql.NVarChar(180), row.item_name)
        .input('hsnCode', sql.NVarChar(30), row.hsn_code || null)
        .input('uom', sql.NVarChar(30), row.uom || null)
        .input('quantity', sql.Decimal(18,4), qty)
        .input('rate', sql.Decimal(18,4), rate)
        .input('amount', sql.Decimal(18,2), round(qty * rate))
        .input('specification', sql.NVarChar(500), row.specification || null)
        .query(`INSERT INTO dbo.costing_packing_items
          (costing_id,item_code,item_name,hsn_code,uom,quantity,rate,amount,specification)
          VALUES (@costingId,@itemCode,@itemName,@hsnCode,@uom,@quantity,@rate,@amount,@specification)`);
    }
    await transaction.commit();
    const result = await pool.request().input('costingId', sql.BigInt, costingId)
      .query('SELECT * FROM dbo.costing_packing_items WHERE costing_id=@costingId ORDER BY packing_item_id');
    return sendSuccess(res, 'Packing items saved successfully.', result.recordset);
  } catch (error) {
    await transaction.rollback(); if (error.number === 50001) error.statusCode = 404; throw error;
  }
};

// ======================================================
// 9. SAVE LABOUR
// PUT /api/costing/:id/labour
//
// Accepts:
// { labour: [{ charge_key, description, amount, labour_id }] }
// or an array directly.
// ======================================================

export const saveLabour = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();

  const rows = Array.isArray(req.body)
    ? req.body
    : req.body.labour || [];

  if (!Array.isArray(rows)) {
    const error = new Error('Labour must be an array.');
    error.statusCode = 400;
    throw error;
  }

  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    await new sql.Request(transaction)
      .input('costingId', sql.BigInt, costingId)
      .query(`
        IF NOT EXISTS (
          SELECT 1 FROM dbo.costing_headers
          WHERE costing_id = @costingId
        )
        BEGIN
          THROW 50001, 'Costing record not found.', 1;
        END;

        DELETE FROM dbo.costing_labour
        WHERE costing_id = @costingId;
      `);

    for (const item of rows) {
      if (!item.charge_key) continue;

      await new sql.Request(transaction)
        .input('costingId', sql.BigInt, costingId)
        .input('labourId', sql.Int, item.labour_id || null)
        .input('chargeKey', sql.NVarChar(50), item.charge_key)
        .input('description', sql.NVarChar(160), item.description || item.charge_key)
        .input('amount', sql.Decimal(18, 2), number(item.amount))
        .query(`
          INSERT INTO dbo.costing_labour (
            costing_id,
            labour_id,
            charge_key,
            description,
            amount
          )
          VALUES (
            @costingId,
            @labourId,
            @chargeKey,
            @description,
            @amount
          )
        `);
    }

    await transaction.commit();

    const result = await pool.request()
      .input('costingId', sql.BigInt, costingId)
      .query(`
        SELECT *
        FROM dbo.costing_labour
        WHERE costing_id = @costingId
        ORDER BY costing_labour_id
      `);

    return sendSuccess(res, 'Labour saved successfully.', result.recordset);
  } catch (error) {
    await transaction.rollback();

    if (error.number === 50001) error.statusCode = 404;

    throw error;
  }
};

// ======================================================
// 10. SAVE CHARGES
// PUT /api/costing/:id/charges
// ======================================================

export const saveCharges = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();
  const body = req.body || {};

  await ensureCostingExists(pool, costingId);

  const result = await pool.request()
    .input('costingId', sql.BigInt, costingId)
    .input('packingPercent', sql.Decimal(9, 4), number(body.packing_percent))
    .input('packingValue', sql.Decimal(18, 2), number(body.packing_value))
    .input('escalationPercent', sql.Decimal(9, 4), number(body.escalation_percent))
    .input('escalationValue', sql.Decimal(18, 2), number(body.escalation_value))
    .input('overheadPercent', sql.Decimal(9, 4), number(body.overhead_percent))
    .input('overheadValue', sql.Decimal(18, 2), number(body.overhead_value))
    .input('bankMiscPercent', sql.Decimal(9, 4), number(body.bank_misc_percent))
    .input('bankMiscValue', sql.Decimal(18, 2), number(body.bank_misc_value))
    .input('transportPercent', sql.Decimal(9, 4), number(body.transport_handling_percent))
    .input('transportValue', sql.Decimal(18, 2), number(body.transport_handling_value))
    .input('profitPercent', sql.Decimal(9, 4), number(body.profit_percent))
    .input('profitValue', sql.Decimal(18, 2), number(body.profit_value))
    .input('freightAmount', sql.Decimal(18, 2), number(body.freight_amount))
    .input('insurancePercent', sql.Decimal(9, 4), number(body.insurance_percent))
    .input('insuranceValue', sql.Decimal(18, 2), number(body.insurance_value))
    .query(`
      IF EXISTS (
        SELECT 1 FROM dbo.costing_charges
        WHERE costing_id = @costingId
      )
      BEGIN
        UPDATE dbo.costing_charges
        SET
          packing_percent = @packingPercent,
          packing_value = @packingValue,
          escalation_percent = @escalationPercent,
          escalation_value = @escalationValue,
          overhead_percent = @overheadPercent,
          overhead_value = @overheadValue,
          bank_misc_percent = @bankMiscPercent,
          bank_misc_value = @bankMiscValue,
          transport_handling_percent = @transportPercent,
          transport_handling_value = @transportValue,
          profit_percent = @profitPercent,
          profit_value = @profitValue,
          freight_amount = @freightAmount,
          insurance_percent = @insurancePercent,
          insurance_value = @insuranceValue,
          updated_at = SYSDATETIME()
        WHERE costing_id = @costingId;
      END
      ELSE
      BEGIN
        INSERT INTO dbo.costing_charges (
          costing_id,
          packing_percent,
          packing_value,
          escalation_percent,
          escalation_value,
          overhead_percent,
          overhead_value,
          bank_misc_percent,
          bank_misc_value,
          transport_handling_percent,
          transport_handling_value,
          profit_percent,
          profit_value,
          freight_amount,
          insurance_percent,
          insurance_value
        )
        VALUES (
          @costingId,
          @packingPercent,
          @packingValue,
          @escalationPercent,
          @escalationValue,
          @overheadPercent,
          @overheadValue,
          @bankMiscPercent,
          @bankMiscValue,
          @transportPercent,
          @transportValue,
          @profitPercent,
          @profitValue,
          @freightAmount,
          @insurancePercent,
          @insuranceValue
        );
      END;

      SELECT TOP 1 *
      FROM dbo.costing_charges
      WHERE costing_id = @costingId
      ORDER BY charge_id DESC;
    `);

  return sendSuccess(
    res,
    'Costing charges saved successfully.',
    result.recordset[0]
  );
};

// ======================================================
// 11. CALCULATE COSTING
// POST /api/costing/:id/calculate
// ======================================================

export const calculate = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();

  const costing = await loadCosting(pool, costingId);

  if (!costing) {
    return sendSuccess(res, 'Costing record not found.', null, 404);
  }

  // Convert saved labour rows into the object expected
  // by calculateCosting().
  const labour = {};

  for (const item of costing.labour) {
    labour[item.charge_key] = number(item.amount);
  }

  const chargesRow = costing.charges || {};

  const charges = {
    packingPercent: number(chargesRow.packing_percent),
    packingValue: number(chargesRow.packing_value),
    escalationPercent: number(chargesRow.escalation_percent),
    escalationValue: number(chargesRow.escalation_value),
    overheadPercent: number(chargesRow.overhead_percent),
    overheadValue: number(chargesRow.overhead_value),
    bankMiscPercent: number(chargesRow.bank_misc_percent),
    bankMiscValue: number(chargesRow.bank_misc_value),
    transportHandlingPercent: number(chargesRow.transport_handling_percent),
    transportHandlingValue: number(chargesRow.transport_handling_value),
    profitPercent: number(chargesRow.profit_percent),
    profitValue: number(chargesRow.profit_value),
    freightAmount: number(chargesRow.freight_amount),
    insurancePercent: number(chargesRow.insurance_percent),
    insuranceValue: number(chargesRow.insurance_value),
  };

  const calculated = calculateCosting({
    materials: costing.materials.map((item) => ({
      quantity: item.quantity,
      rate: item.rate,
    })),
    labour,
    charges,
    commissionPercent: costing.commission_percent,
    conversionRate: costing.conversion_rate,
  });

  await pool.request()
    .input('costingId', sql.BigInt, costingId)
    .input('primeCost', sql.Decimal(18, 2), calculated.primeCost)
    .input('labourTotal', sql.Decimal(18, 2), calculated.labourTotal)
    .input('packingValue', sql.Decimal(18, 2), calculated.packingValue)
    .input('escalationValue', sql.Decimal(18, 2), calculated.escalationValue)
    .input('overheadValue', sql.Decimal(18, 2), calculated.overheadValue)
    .input('bankMiscValue', sql.Decimal(18, 2), calculated.bankMiscValue)
    .input('transportValue', sql.Decimal(18, 2), calculated.transportHandlingValue)
    .input('profitValue', sql.Decimal(18, 2), calculated.profitValue)
    .input('basicCost', sql.Decimal(18, 2), calculated.basicCost)
    .input('exFactoryPrice', sql.Decimal(18, 2), calculated.exFactoryPrice)
    .input('commissionValue', sql.Decimal(18, 2), calculated.commissionValue)
    .input('fobPrice', sql.Decimal(18, 2), calculated.fobPrice)
    .input('cnfPrice', sql.Decimal(18, 2), calculated.cnfPrice)
    .input('insuranceValue', sql.Decimal(18, 2), calculated.insuranceValue)
    .input('cifPrice', sql.Decimal(18, 2), calculated.cifPrice)
    .input('valueInEuro', sql.Decimal(18, 2), calculated.valueInEuro)
    .query(`
      UPDATE dbo.costing_headers
      SET
        prime_cost = @primeCost,
        labour_total = @labourTotal,
        packing_value = @packingValue,
        escalation_value = @escalationValue,
        overhead_value = @overheadValue,
        bank_misc_value = @bankMiscValue,
        transport_handling_value = @transportValue,
        profit_value = @profitValue,
        basic_cost = @basicCost,
        ex_factory_price = @exFactoryPrice,
        commission_value = @commissionValue,
        fob_price = @fobPrice,
        cnf_price = @cnfPrice,
        insurance_value = @insuranceValue,
        cif_price = @cifPrice,
        value_in_euro = @valueInEuro,
        updated_at = SYSDATETIME()
      WHERE costing_id = @costingId
    `);

  return sendSuccess(
    res,
    'Costing calculated and saved successfully.',
    calculated
  );
};

// ======================================================
// 12. APPROVE COSTING
// PATCH /api/costing/:id/approve
// ======================================================

export const approveCosting = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();

  const newStatus = req.body?.status || 'Approved';
  const allowedStatuses = ['Draft', 'Pending', 'Approved', 'Rejected'];

  if (!allowedStatuses.includes(newStatus)) {
    const error = new Error('Invalid approval status.');
    error.statusCode = 400;
    throw error;
  }

  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const current = await new sql.Request(transaction)
      .input('costingId', sql.BigInt, costingId)
      .query(`
        SELECT approval_status
        FROM dbo.costing_headers
        WHERE costing_id = @costingId
      `);

    if (!current.recordset.length) {
      const error = new Error('Costing record not found.');
      error.statusCode = 404;
      throw error;
    }

    const previousStatus = current.recordset[0].approval_status;

    await new sql.Request(transaction)
      .input('costingId', sql.BigInt, costingId)
      .input('previousStatus', sql.NVarChar(20), previousStatus)
      .input('newStatus', sql.NVarChar(20), newStatus)
      .input('approvedBy', sql.NVarChar(100), req.body?.approved_by || null)
      .input('remarks', sql.NVarChar(1000), req.body?.remarks || null)
      .query(`
        UPDATE dbo.costing_headers
        SET
          approval_status = @newStatus,
          updated_at = SYSDATETIME()
        WHERE costing_id = @costingId;

        INSERT INTO dbo.costing_approval_history (
          costing_id,
          previous_status,
          new_status,
          approved_by,
          remarks,
          action_date
        )
        VALUES (
          @costingId,
          @previousStatus,
          @newStatus,
          @approvedBy,
          @remarks,
          SYSDATETIME()
        );
      `);

    await transaction.commit();

    return sendSuccess(res, `Costing status changed to ${newStatus}.`, {
      costing_id: costingId,
      previous_status: previousStatus,
      approval_status: newStatus,
    });
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

// ======================================================
// 13. COSTING REPORT
// GET /api/costing/:id/report
// ======================================================

export const getCostingReport = async (req, res) => {
  const costingId = validateId(req.params.id, 'costing ID');
  const pool = await getPool();

  const costing = await loadCosting(pool, costingId);

  if (!costing) {
    return sendSuccess(res, 'Costing record not found.', null, 404);
  }

  const report = {
    costing: {
      costing_id: costing.costing_id,
      costing_no: costing.costing_no,
      costing_date: costing.costing_date,
      costing_type: costing.costing_type,
      approval_status: costing.approval_status,
      order_quantity: costing.order_quantity,
      style_name: costing.style_name,
      buyer_name: costing.buyer_name,
      currency_name: costing.currency_name,
    },

    materials: costing.materials,
    packingItems: costing.packingItems,
    labour: costing.labour,
    charges: costing.charges,

    totals: {
      prime_cost: costing.prime_cost,
      labour_total: costing.labour_total,
      packing_value: costing.packing_value,
      escalation_value: costing.escalation_value,
      overhead_value: costing.overhead_value,
      bank_misc_value: costing.bank_misc_value,
      transport_handling_value: costing.transport_handling_value,
      basic_cost: costing.basic_cost,
      profit_value: costing.profit_value,
      ex_factory_price: costing.ex_factory_price,
      commission_value: costing.commission_value,
      fob_price: costing.fob_price,
      cnf_price: costing.cnf_price,
      insurance_value: costing.insurance_value,
      cif_price: costing.cif_price,
      value_in_euro: costing.value_in_euro,
    },

    approvalHistory: costing.approvalHistory,
  };

  return sendSuccess(res, 'Costing report fetched successfully.', report);
};
