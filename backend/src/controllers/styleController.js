import { getPool, sql } from "../config/db.js";
import AppError from "../utils/errors.js";

// --------------------------------------------------
// COMMON VALIDATION HELPERS
// --------------------------------------------------

function parseStyleId(rawId) {
  const id = String(rawId ?? "");

  if (!/^[1-9]\d*$/.test(id)) {
    throw new AppError("Invalid Style ID");
  }

  return id;
}

function parseOperationTypeId(value) {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid operation type ID");
  }

  return id;
}

function parseRate(value, fieldName = "Rate") {
  const rate = Number(value);

  if (!Number.isFinite(rate) || rate < 0) {
    throw new AppError(`${fieldName} must be a valid non-negative number`);
  }

  return rate;
}

function parseDate(value, fieldName = "Date") {
  const date = String(value ?? "").trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new AppError(`${fieldName} must use YYYY-MM-DD format`);
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    throw new AppError(`${fieldName} is not a valid date`);
  }

  return date;
}

function parseNullableDate(value, fieldName = "End date") {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return parseDate(value, fieldName);
}

function parseBoolean(value, fieldName) {
  if (typeof value !== "boolean") {
    throw new AppError(`${fieldName} must be true or false`);
  }

  return value;
}

function parseOptionalText(value, fieldName, maxLength = 120) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    throw new AppError(`${fieldName} must be text`);
  }

  const text = value.trim();

  if (text.length > maxLength) {
    throw new AppError(`${fieldName} cannot exceed ${maxLength} characters`);
  }

  return text || null;
}

async function ensureStyleExists(request, styleId) {
  const result = await request
    .input("styleIdCheck", sql.BigInt, styleId)
    .query(`
      SELECT style_id
      FROM dbo.styles
      WHERE style_id = @styleIdCheck
    `);

  if (!result.recordset.length) {
    throw new AppError("Style not found", 404);
  }
}

// --------------------------------------------------
// GET ACTIVE OPERATION TYPES
// GET /api/operation-types
// --------------------------------------------------

export async function listOperationTypes(req, res) {
  const pool = await getPool();

  const result = await pool.request().query(`
    SELECT
      operation_type_id,
      operation_code,
      operation_name,
      description,
      is_active
    FROM dbo.operation_types
    WHERE is_active = 1
    ORDER BY operation_type_id
  `);

  res.json({
    success: true,
    count: result.recordset.length,
    data: result.recordset
  });
}

// --------------------------------------------------
// GET STYLE OPERATION RATES
// GET /api/styles/:id/operation-rates
// --------------------------------------------------

export async function listStyleOperationRates(req, res) {
  const styleId = parseStyleId(req.params.id);
  const pool = await getPool();

  const styleResult = await pool.request()
    .input("styleId", sql.BigInt, styleId)
    .query(`
      SELECT style_id
      FROM dbo.styles
      WHERE style_id = @styleId
    `);

  if (!styleResult.recordset.length) {
    throw new AppError("Style not found", 404);
  }

  const result = await pool.request()
    .input("styleId", sql.BigInt, styleId)
    .query(`
      SELECT
        sor.style_operation_rate_id,
        sor.style_id,
        sor.operation_type_id,
        ot.operation_code,
        ot.operation_name,
        sor.rate_per_piece,
        sor.is_applicable,
        sor.effective_from,
        sor.effective_to,
        sor.approved,
        sor.approved_by,
        sor.created_by,
        sor.created_at
      FROM dbo.style_operation_rates AS sor
      INNER JOIN dbo.operation_types AS ot
        ON ot.operation_type_id = sor.operation_type_id
      WHERE sor.style_id = @styleId
      ORDER BY
        sor.operation_type_id,
        sor.effective_from DESC,
        sor.style_operation_rate_id DESC
    `);

  res.json({
    success: true,
    count: result.recordset.length,
    data: result.recordset
  });
}

// --------------------------------------------------
// SAVE STYLE OPERATION RATES
// PUT /api/styles/:id/operation-rates
//
// Expected request body:
// {
//   "rates": [
//     {
//       "operationTypeId": 2,
//       "ratePerPiece": 12.50,
//       "isApplicable": true,
//       "effectiveFrom": "2026-11-30",
//       "effectiveTo": null,
//       "approved": false,
//       "approvedBy": null,
//       "createdBy": "Admin"
//     }
//   ]
// }
// --------------------------------------------------

export async function saveStyleOperationRates(req, res) {
  const styleId = parseStyleId(req.params.id);
  const rates = req.body?.rates;

  if (!Array.isArray(rates)) {
    throw new AppError("Request body must contain a rates array");
  }

  if (rates.length > 55) {
    throw new AppError("A maximum of 55 operation rates can be saved at once");
  }

  const preparedRates = rates.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new AppError(`Invalid rate record at position ${index + 1}`);
    }

    const operationTypeId = parseOperationTypeId(item.operationTypeId);
    const ratePerPiece = parseRate(item.ratePerPiece, "Rate per piece");

    const isApplicable =
      item.isApplicable === undefined
        ? true
        : parseBoolean(item.isApplicable, "isApplicable");

    const effectiveFrom = parseDate(
      item.effectiveFrom,
      "Effective from"
    );

    const effectiveTo = parseNullableDate(
      item.effectiveTo,
      "Effective to"
    );

    if (effectiveTo && effectiveTo < effectiveFrom) {
      throw new AppError("Effective to cannot be earlier than effective from");
    }

    const approved =
      item.approved === undefined
        ? false
        : parseBoolean(item.approved, "approved");

    return {
      operationTypeId,
      ratePerPiece,
      isApplicable,
      effectiveFrom,
      effectiveTo,
      approved,
      approvedBy: parseOptionalText(item.approvedBy, "Approved by"),
      createdBy: parseOptionalText(item.createdBy, "Created by")
    };
  });

  const uniqueKeys = new Set();

  for (const item of preparedRates) {
    const key = `${item.operationTypeId}_${item.effectiveFrom}`;

    if (uniqueKeys.has(key)) {
      throw new AppError(
        "Duplicate operation type and effective date in the request"
      );
    }

    uniqueKeys.add(key);
  }

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);

  await transaction.begin();

  try {
    await ensureStyleExists(
      new sql.Request(transaction),
      styleId
    );

    const savedRates = [];

    for (const item of preparedRates) {
      // Confirm that the operation exists and is active.
      const operationResult = await new sql.Request(transaction)
        .input("operationTypeId", sql.Int, item.operationTypeId)
        .query(`
          SELECT operation_type_id
          FROM dbo.operation_types
          WHERE operation_type_id = @operationTypeId
            AND is_active = 1
        `);

      if (!operationResult.recordset.length) {
        throw new AppError(
          `Operation type ${item.operationTypeId} was not found or is inactive`
        );
      }

      // Update an existing record for this style, operation and
      // effective date. Otherwise insert a new historical record.
      const existingResult = await new sql.Request(transaction)
        .input("styleId", sql.BigInt, styleId)
        .input("operationTypeId", sql.Int, item.operationTypeId)
        .input("effectiveFrom", sql.Date, item.effectiveFrom)
        .query(`
          SELECT TOP 1 style_operation_rate_id
          FROM dbo.style_operation_rates
          WHERE style_id = @styleId
            AND operation_type_id = @operationTypeId
            AND effective_from = @effectiveFrom
          ORDER BY style_operation_rate_id DESC
        `);

      const request = new sql.Request(transaction);

      request.input("styleId", sql.BigInt, styleId);
      request.input("operationTypeId", sql.Int, item.operationTypeId);
      request.input("ratePerPiece", sql.Decimal(18, 4), item.ratePerPiece);
      request.input("isApplicable", sql.Bit, item.isApplicable);
      request.input("effectiveFrom", sql.Date, item.effectiveFrom);
      request.input("effectiveTo", sql.Date, item.effectiveTo);
      request.input("approved", sql.Bit, item.approved);
      request.input("approvedBy", sql.NVarChar(120), item.approvedBy);
      request.input("createdBy", sql.NVarChar(120), item.createdBy);

      let result;

      if (existingResult.recordset.length) {
        const existingId =
          existingResult.recordset[0].style_operation_rate_id;

        request.input("rateId", sql.BigInt, existingId);

        result = await request.query(`
          UPDATE dbo.style_operation_rates
          SET
            rate_per_piece = @ratePerPiece,
            is_applicable = @isApplicable,
            effective_to = @effectiveTo,
            approved = @approved,
            approved_by = @approvedBy
          OUTPUT INSERTED.*
          WHERE style_operation_rate_id = @rateId
        `);
      } else {
        result = await request.query(`
          INSERT INTO dbo.style_operation_rates (
            style_id,
            operation_type_id,
            rate_per_piece,
            is_applicable,
            effective_from,
            effective_to,
            approved,
            approved_by,
            created_by
          )
          OUTPUT INSERTED.*
          VALUES (
            @styleId,
            @operationTypeId,
            @ratePerPiece,
            @isApplicable,
            @effectiveFrom,
            @effectiveTo,
            @approved,
            @approvedBy,
            @createdBy
          )
        `);
      }

      savedRates.push(result.recordset[0]);
    }

    await transaction.commit();

    res.json({
      success: true,
      message: "Style operation rates saved successfully",
      count: savedRates.length,
      data: savedRates
    });
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {
      // Preserve the original database error.
    }

    throw error;
  }
}

// --------------------------------------------------
// GET FABRICATION RATE HISTORY
// GET /api/styles/:id/fabrication-history
// --------------------------------------------------

export async function listFabricationRateHistory(req, res) {
  const styleId = parseStyleId(req.params.id);
  const pool = await getPool();

  const styleResult = await pool.request()
    .input("styleId", sql.BigInt, styleId)
    .query(`
      SELECT style_id
      FROM dbo.styles
      WHERE style_id = @styleId
    `);

  if (!styleResult.recordset.length) {
    throw new AppError("Style not found", 404);
  }

  const result = await pool.request()
    .input("styleId", sql.BigInt, styleId)
    .query(`
      SELECT
        fabrication_rate_history_id,
        style_id,
        effective_date,
        internal_rate,
        external_rate,
        created_by,
        created_at
      FROM dbo.style_fabrication_rate_history
      WHERE style_id = @styleId
      ORDER BY
        effective_date DESC,
        fabrication_rate_history_id DESC
    `);

  res.json({
    success: true,
    count: result.recordset.length,
    data: result.recordset
  });
}

// --------------------------------------------------
// SAVE FABRICATION RATE HISTORY
// POST /api/styles/:id/fabrication-history
//
// Expected request body:
// {
//   "effectiveDate": "2026-11-30",
//   "internalRate": 100,
//   "externalRate": 120,
//   "createdBy": "Admin"
// }
// --------------------------------------------------

export async function saveFabricationRate(req, res) {
  const styleId = parseStyleId(req.params.id);
  const body = req.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("A JSON request body is required");
  }

  const effectiveDate = parseDate(
    body.effectiveDate,
    "Effective date"
  );

  const internalRate = parseRate(
    body.internalRate,
    "Internal fabrication rate"
  );

  const externalRate = parseRate(
    body.externalRate,
    "External fabrication rate"
  );

  const createdBy = parseOptionalText(
    body.createdBy,
    "Created by"
  );

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);

  await transaction.begin();

  try {
    await ensureStyleExists(
      new sql.Request(transaction),
      styleId
    );

    const result = await new sql.Request(transaction)
      .input("styleId", sql.BigInt, styleId)
      .input("effectiveDate", sql.Date, effectiveDate)
      .input("internalRate", sql.Decimal(18, 4), internalRate)
      .input("externalRate", sql.Decimal(18, 4), externalRate)
      .input("createdBy", sql.NVarChar(120), createdBy)
      .query(`
        INSERT INTO dbo.style_fabrication_rate_history (
          style_id,
          effective_date,
          internal_rate,
          external_rate,
          created_by
        )
        OUTPUT INSERTED.*
        VALUES (
          @styleId,
          @effectiveDate,
          @internalRate,
          @externalRate,
          @createdBy
        )
      `);

    await transaction.commit();

    res.status(201).json({
      success: true,
      message: "Fabrication rate history saved successfully",
      data: result.recordset[0]
    });
  } catch (error) {
    try {
      await transaction.rollback();
    } catch {
      // Preserve the original database error.
    }

    throw error;
  }
}