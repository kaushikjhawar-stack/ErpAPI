import { getPool, sql } from '../config/db.js';

const TABLE = 'dbo.labours';

function clean(value) {
  if (value === undefined || value === null) return null;
  const result = String(value).trim();
  return result === '' ? null : result;
}

function toStatus(value) {
  // The UI currently uses "Non-Active"; keep the database value consistent.
  return value === 'Non-Active' || value === 'Inactive' ? 'Inactive' : 'Active';
}

function mapLabour(row) {
  return {
    labourId: row.labour_id,
    labourCode: row.labour_code ?? '',
    labourName: row.labour_name ?? '',
    labourType: row.labour_type_name ?? '',
    labourTypeId: row.labour_type_id ?? null,
    contractorCode: row.contractor_code ?? '',
    contractorName: row.contractor_name ?? '',
    contractorId: row.contractor_id ?? null,
    phone: row.phone ?? '',
    telephoneNo: row.phone ?? '',
    address: row.address ?? '',
    contactPerson: row.contact_person ?? '',
    panNo: row.pan_number ?? '',
    voterCardNo: row.voter_card_number ?? '',
    aadharNo: row.aadhaar_number ?? '',
    status: row.status === 'Inactive' ? 'Non-Active' : (row.status ?? 'Active'),
    gstinNo: row.gstin ?? '',
    stateCode: row.state_code ?? '',
    commissionRate: row.commission_rate == null ? '0.00' : String(row.commission_rate),
    fabricatorCategory: row.fabricator_category ?? '',
    fabricatorRateType: row.fabricator_rate_type ?? '',
    acHolderName: row.account_holder_name ?? '',
    accountNo: row.bank_account_number ?? '',
    bankName: row.bank_name ?? '',
    branch: row.bank_branch ?? '',
    ifscCode: row.ifsc_code ?? '',
    locationCode: row.location_code ?? '',
    locationName: row.location_name ?? '',
    joinedOn: row.joined_on ?? null,
  };
}

async function resolveLookups(pool, data) {
  const request = pool.request();
  const labourTypeName = clean(data.labourType);
  const contractorCode = clean(data.contractorCode);
  const locationCode = clean(data.locationCode);

  let labourTypeId = null;
  let contractorId = null;
  let locationId = null;

  if (labourTypeName) {
    const result = await request
      .input('labourTypeName', sql.NVarChar(80), labourTypeName)
      .query(`
        SELECT TOP (1) labour_type_id
        FROM dbo.labour_types
        WHERE labour_type_name = @labourTypeName AND is_active = 1
      `);
    labourTypeId = result.recordset[0]?.labour_type_id ?? null;
    if (!labourTypeId) {
      const error = new Error(`Labour type "${labourTypeName}" was not found or is inactive.`);
      error.statusCode = 400;
      throw error;
    }
  }

  if (contractorCode) {
    const result = await pool.request()
      .input('contractorCode', sql.NVarChar(60), contractorCode)
      .query(`
        SELECT TOP (1) contractor_id
        FROM dbo.contractors
        WHERE contractor_code = @contractorCode
      `);
    contractorId = result.recordset[0]?.contractor_id ?? null;
    if (!contractorId) {
      const error = new Error(`Contractor code "${contractorCode}" was not found.`);
      error.statusCode = 400;
      throw error;
    }
  }

  if (locationCode) {
    const result = await pool.request()
      .input('locationCode', sql.NVarChar(40), locationCode)
      .query(`
        SELECT TOP (1) location_id
        FROM dbo.locations
        WHERE location_code = @locationCode AND is_active = 1
      `);
    locationId = result.recordset[0]?.location_id ?? null;
    if (!locationId) {
      const error = new Error(`Location code "${locationCode}" was not found or is inactive.`);
      error.statusCode = 400;
      throw error;
    }
  }

  return { labourTypeId, contractorId, locationId };
}

function bindLabour(request, data, lookups) {
  request
    .input('labour_code', sql.NVarChar(30), clean(data.labourCode))
    .input('labour_name', sql.NVarChar(160), clean(data.labourName))
    .input('labour_type_id', sql.Int, lookups.labourTypeId)
    .input('contractor_id', sql.Int, lookups.contractorId)
    .input('phone', sql.NVarChar(30), clean(data.telephoneNo ?? data.phone))
    .input('address', sql.NVarChar(500), clean(data.address))
    .input('status', sql.NVarChar(20), toStatus(data.status))
    .input('contact_person', sql.NVarChar(160), clean(data.contactPerson))
    .input('pan_number', sql.NVarChar(20), clean(data.panNo))
    .input('voter_card_number', sql.NVarChar(30), clean(data.voterCardNo))
    .input('aadhaar_number', sql.NVarChar(20), clean(data.aadharNo))
    .input('gstin', sql.NVarChar(40), clean(data.gstinNo))
    .input('state_code', sql.NVarChar(10), clean(data.stateCode))
    .input('commission_rate', sql.Decimal(18, 2), Number(data.commissionRate || 0))
    .input('fabricator_category', sql.NVarChar(40), clean(data.fabricatorCategory))
    .input('fabricator_rate_type', sql.NVarChar(40), clean(data.fabricatorRateType))
    .input('account_holder_name', sql.NVarChar(160), clean(data.acHolderName))
    .input('bank_account_number', sql.NVarChar(40), clean(data.accountNo))
    .input('bank_name', sql.NVarChar(120), clean(data.bankName))
    .input('bank_branch', sql.NVarChar(120), clean(data.branch))
    .input('ifsc_code', sql.NVarChar(20), clean(data.ifscCode))
    .input('location_id', sql.Int, lookups.locationId);
  return request;
}

const SELECT_SQL = `
  SELECT
    l.labour_id,
    l.labour_code,
    l.labour_name,
    l.labour_type_id,
    lt.labour_type_name,
    l.contractor_id,
    c.contractor_code,
    c.contractor_name,
    l.phone,
    l.address,
    l.status,
    l.joined_on,
    l.contact_person,
    l.pan_number,
    l.voter_card_number,
    l.aadhaar_number,
    l.gstin,
    l.state_code,
    l.commission_rate,
    l.fabricator_category,
    l.fabricator_rate_type,
    l.account_holder_name,
    l.bank_account_number,
    l.bank_name,
    l.bank_branch,
    l.ifsc_code,
    l.location_id,
    loc.location_code,
    loc.location_name
  FROM dbo.labours l
  LEFT JOIN dbo.labour_types lt ON lt.labour_type_id = l.labour_type_id
  LEFT JOIN dbo.contractors c ON c.contractor_id = l.contractor_id
  LEFT JOIN dbo.locations loc ON loc.location_id = l.location_id
`;

export async function listLabours(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      ${SELECT_SQL}
      ORDER BY l.labour_id DESC
    `);
    res.status(200).json({ success: true, data: result.recordset.map(mapLabour) });
  } catch (error) {
    next(error);
  }
}

export async function getLabour(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid labour ID.' });
    }
    const pool = await getPool();
    const result = await pool.request()
      .input('labourId', sql.Int, id)
      .query(`${SELECT_SQL} WHERE l.labour_id = @labourId`);
    if (!result.recordset.length) {
      return res.status(404).json({ success: false, message: 'Labour record not found.' });
    }
    res.json({ success: true, data: mapLabour(result.recordset[0]) });
  } catch (error) {
    next(error);
  }
}

export async function createLabour(req, res, next) {
  try {
    const data = req.body ?? {};
    const labourCode = clean(data.labourCode);
    const labourName = clean(data.labourName);
    if (!labourCode || !labourName) {
      return res.status(400).json({ success: false, message: 'Labour Code and Labour Name are required.' });
    }
    if (Number.isNaN(Number(data.commissionRate || 0))) {
      return res.status(400).json({ success: false, message: 'Commission Rate must be a valid number.' });
    }

    const pool = await getPool();
    const lookups = await resolveLookups(pool, data);
    const request = bindLabour(pool.request(), { ...data, labourCode, labourName }, lookups);

    const result = await request.query(`
      INSERT INTO dbo.labours (
        labour_code, labour_name, labour_type_id, contractor_id, phone, address,
        status, contact_person, pan_number, voter_card_number, aadhaar_number,
        gstin, state_code, commission_rate, fabricator_category, fabricator_rate_type,
        account_holder_name, bank_account_number, bank_name, bank_branch, ifsc_code, location_id
      )
      OUTPUT INSERTED.labour_id
      VALUES (
        @labour_code, @labour_name, @labour_type_id, @contractor_id, @phone, @address,
        @status, @contact_person, @pan_number, @voter_card_number, @aadhaar_number,
        @gstin, @state_code, @commission_rate, @fabricator_category, @fabricator_rate_type,
        @account_holder_name, @bank_account_number, @bank_name, @bank_branch, @ifsc_code, @location_id
      )
    `);

    const id = result.recordset[0].labour_id;
    const saved = await pool.request().input('labourId', sql.Int, id)
      .query(`${SELECT_SQL} WHERE l.labour_id = @labourId`);

    res.status(201).json({ success: true, message: 'Labour created successfully.', data: mapLabour(saved.recordset[0]) });
  } catch (error) {
    if (error.number === 2627 || error.number === 2601) {
      error.statusCode = 409;
      error.message = 'Labour Code already exists.';
    }
    next(error);
  }
}

export async function updateLabour(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid labour ID.' });
    }

    const data = req.body ?? {};
    const labourName = clean(data.labourName);
    if (!labourName) {
      return res.status(400).json({ success: false, message: 'Labour Name is required.' });
    }
    if (Number.isNaN(Number(data.commissionRate || 0))) {
      return res.status(400).json({ success: false, message: 'Commission Rate must be a valid number.' });
    }

    const pool = await getPool();
    const lookups = await resolveLookups(pool, data);
    const request = bindLabour(pool.request(), data, lookups)
      .input('labourId', sql.Int, id);

    const result = await request.query(`
      UPDATE dbo.labours
      SET
        labour_name = @labour_name,
        labour_type_id = @labour_type_id,
        contractor_id = @contractor_id,
        phone = @phone,
        address = @address,
        status = @status,
        contact_person = @contact_person,
        pan_number = @pan_number,
        voter_card_number = @voter_card_number,
        aadhaar_number = @aadhaar_number,
        gstin = @gstin,
        state_code = @state_code,
        commission_rate = @commission_rate,
        fabricator_category = @fabricator_category,
        fabricator_rate_type = @fabricator_rate_type,
        account_holder_name = @account_holder_name,
        bank_account_number = @bank_account_number,
        bank_name = @bank_name,
        bank_branch = @bank_branch,
        ifsc_code = @ifsc_code,
        location_id = @location_id
      WHERE labour_id = @labourId;

      SELECT @@ROWCOUNT AS affectedRows;
    `);

    if (!result.recordset[0]?.affectedRows) {
      return res.status(404).json({ success: false, message: 'Labour record not found.' });
    }

    const saved = await pool.request().input('labourId', sql.Int, id)
      .query(`${SELECT_SQL} WHERE l.labour_id = @labourId`);

    res.json({ success: true, message: 'Labour updated successfully.', data: mapLabour(saved.recordset[0]) });
  } catch (error) {
    if (error.number === 2627 || error.number === 2601) {
      error.statusCode = 409;
      error.message = 'Labour Code already exists.';
    }
    next(error);
  }
}

export async function deleteLabour(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid labour ID.' });
    }
    const pool = await getPool();
    const result = await pool.request()
      .input('labourId', sql.Int, id)
      .query(`
        DELETE FROM dbo.labours WHERE labour_id = @labourId;
        SELECT @@ROWCOUNT AS affectedRows;
      `);

    if (!result.recordset[0]?.affectedRows) {
      return res.status(404).json({ success: false, message: 'Labour record not found.' });
    }
    res.json({ success: true, message: 'Labour deleted successfully.' });
  } catch (error) {
    next(error);
  }
}
