import { getPool, sql } from "../config/db.js";

const SELECT_SQL = `
  SELECT
    mo.machine_operator_id,
    mo.operator_code,
    mo.operator_name,
    mo.address,
    mo.phone,
    mo.operation_type_id,
    ot.operation_name AS operation_type,
    mo.contractor_id,
    c.contractor_code,
    c.contractor_name,
    mo.pan_number,
    mo.voter_card_number,
    mo.aadhaar_number,
    mo.account_holder_name,
    mo.bank_account_number,
    mo.bank_name,
    mo.bank_branch,
    mo.ifsc_code,
    mo.print_payment_voucher,
    mo.status
  FROM dbo.machine_operators AS mo
  LEFT JOIN dbo.operation_types AS ot
    ON ot.operation_type_id = mo.operation_type_id
  LEFT JOIN dbo.contractors AS c
    ON c.contractor_id = mo.contractor_id
`;

function text(value, max, label, required = false) {
  const v = String(value ?? "").trim();
  if (required && !v) throw Object.assign(new Error(`${label} is required.`), { statusCode: 400 });
  if (v.length > max) throw Object.assign(new Error(`${label} cannot exceed ${max} characters.`), { statusCode: 400 });
  return v || null;
}

function parseBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw Object.assign(new Error("A JSON request body is required."), { statusCode: 400 });
  }
  return {
    operatorCode: text(body.operator_code, 30, "Operator code", true),
    operatorName: text(body.operator_name, 160, "Operator name", true),
    address: text(body.address, 500, "Address"),
    phone: text(body.phone, 30, "Telephone number"),
    operationType: text(body.operation_type, 100, "Operation type"),
    contractorCode: text(body.contractor_code, 30, "Contractor code"),
    pan: text(body.pan_number, 20, "PAN number"),
    voter: text(body.voter_card_number, 30, "Voter card number"),
    aadhaar: text(body.aadhaar_number, 20, "Aadhaar number"),
    accountHolder: text(body.account_holder_name, 160, "Account holder name"),
    accountNumber: text(body.bank_account_number, 40, "Bank account number"),
    bankName: text(body.bank_name, 120, "Bank name"),
    branch: text(body.bank_branch, 120, "Bank branch"),
    ifsc: text(body.ifsc_code, 20, "IFSC code"),
    voucher: Boolean(body.print_payment_voucher),
    status: body.status === "Inactive" ? "Inactive" : "Active",
  };
}

async function bindOperatorLookups(pool, data) {
  let operationTypeId = null;
  let contractorId = null;

  if (data.operationType) {
    const op = await pool.request()
      .input("operationName", sql.NVarChar(100), data.operationType)
      .query(`
        SELECT operation_type_id
        FROM dbo.operation_types
        WHERE operation_name = @operationName AND is_active = 1
      `);
    if (!op.recordset.length) {
      throw Object.assign(new Error(`Operation type "${data.operationType}" was not found.`), { statusCode: 400 });
    }
    operationTypeId = op.recordset[0].operation_type_id;
  }

  if (data.contractorCode) {
    const contractor = await pool.request()
      .input("contractorCode", sql.NVarChar(30), data.contractorCode)
      .query(`
        SELECT contractor_id
        FROM dbo.contractors
        WHERE contractor_code = @contractorCode AND is_active = 1
      `);
    if (!contractor.recordset.length) {
      throw Object.assign(new Error(`Contractor code "${data.contractorCode}" was not found.`), { statusCode: 400 });
    }
    contractorId = contractor.recordset[0].contractor_id;
  }

  return { operationTypeId, contractorId };
}

function bindFields(request, data, lookups) {
  return request
    .input("operatorCode", sql.NVarChar(30), data.operatorCode)
    .input("operatorName", sql.NVarChar(160), data.operatorName)
    .input("address", sql.NVarChar(500), data.address)
    .input("phone", sql.NVarChar(30), data.phone)
    .input("operationTypeId", sql.Int, lookups.operationTypeId)
    .input("contractorId", sql.Int, lookups.contractorId)
    .input("pan", sql.NVarChar(20), data.pan)
    .input("voter", sql.NVarChar(30), data.voter)
    .input("aadhaar", sql.NVarChar(20), data.aadhaar)
    .input("accountHolder", sql.NVarChar(160), data.accountHolder)
    .input("accountNumber", sql.NVarChar(40), data.accountNumber)
    .input("bankName", sql.NVarChar(120), data.bankName)
    .input("branch", sql.NVarChar(120), data.branch)
    .input("ifsc", sql.NVarChar(20), data.ifsc)
    .input("voucher", sql.Bit, data.voucher)
    .input("status", sql.NVarChar(20), data.status);
}

function validId(raw) {
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw Object.assign(new Error("Invalid machine operator ID."), { statusCode: 400 });
  }
  return id;
}

export async function listMachineOperators(req, res) {
  const pool = await getPool();
  const result = await pool.request().query(`
    ${SELECT_SQL}
    ORDER BY mo.operator_code
  `);
  res.json({ success: true, count: result.recordset.length, data: result.recordset });
}

export async function getMachineOperator(req, res) {
  const id = validId(req.params.id);
  const pool = await getPool();
  const result = await pool.request()
    .input("id", sql.Int, id)
    .query(`${SELECT_SQL} WHERE mo.machine_operator_id = @id`);
  if (!result.recordset.length) return res.status(404).json({ success: false, message: "Machine operator not found." });
  res.json({ success: true, data: result.recordset[0] });
}

export async function createMachineOperator(req, res) {
  const data = parseBody(req.body);
  const pool = await getPool();
  const lookups = await bindOperatorLookups(pool, data);
  const request = pool.request();
  bindFields(request, data, lookups);
  const result = await request.query(`
    INSERT INTO dbo.machine_operators (
      operator_code, operator_name, address, phone, operation_type_id,
      contractor_id, pan_number, voter_card_number, aadhaar_number,
      account_holder_name, bank_account_number, bank_name, bank_branch,
      ifsc_code, print_payment_voucher, status
    )
    OUTPUT INSERTED.machine_operator_id
    VALUES (
      @operatorCode, @operatorName, @address, @phone, @operationTypeId,
      @contractorId, @pan, @voter, @aadhaar, @accountHolder,
      @accountNumber, @bankName, @branch, @ifsc, @voucher, @status
    )
  `);
  const id = result.recordset[0].machine_operator_id;
  const saved = await pool.request().input("id", sql.Int, id)
    .query(`${SELECT_SQL} WHERE mo.machine_operator_id = @id`);
  res.status(201).json({ success: true, message: "Machine operator created.", data: saved.recordset[0] });
}

export async function updateMachineOperator(req, res) {
  const id = validId(req.params.id);
  const data = parseBody(req.body);
  const pool = await getPool();
  const exists = await pool.request().input("id", sql.Int, id)
    .query("SELECT machine_operator_id FROM dbo.machine_operators WHERE machine_operator_id = @id");
  if (!exists.recordset.length) return res.status(404).json({ success: false, message: "Machine operator not found." });

  const lookups = await bindOperatorLookups(pool, data);
  const request = pool.request().input("id", sql.Int, id);
  bindFields(request, data, lookups);
  await request.query(`
    UPDATE dbo.machine_operators SET
      operator_code = @operatorCode,
      operator_name = @operatorName,
      address = @address,
      phone = @phone,
      operation_type_id = @operationTypeId,
      contractor_id = @contractorId,
      pan_number = @pan,
      voter_card_number = @voter,
      aadhaar_number = @aadhaar,
      account_holder_name = @accountHolder,
      bank_account_number = @accountNumber,
      bank_name = @bankName,
      bank_branch = @branch,
      ifsc_code = @ifsc,
      print_payment_voucher = @voucher,
      status = @status
    WHERE machine_operator_id = @id
  `);
  const saved = await pool.request().input("id", sql.Int, id)
    .query(`${SELECT_SQL} WHERE mo.machine_operator_id = @id`);
  res.json({ success: true, message: "Machine operator updated.", data: saved.recordset[0] });
}

export async function deleteMachineOperator(req, res) {
  const id = validId(req.params.id);
  const pool = await getPool();
  const result = await pool.request().input("id", sql.Int, id)
    .query("DELETE FROM dbo.machine_operators WHERE machine_operator_id = @id");
  if (!result.rowsAffected[0]) return res.status(404).json({ success: false, message: "Machine operator not found." });
  res.json({ success: true, message: "Machine operator deleted." });
}
