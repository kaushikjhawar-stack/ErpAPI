
import { getPool, sql } from "../config/db.js";
import definitions from "../config/masterDefinitions.js";
import AppError from "../utils/errors.js";

const allowedResources = Object.keys(definitions);

// ------------------------------------
// GET MASTER DEFINITION
// ------------------------------------

function getDefinition(resource) {
  if (!allowedResources.includes(resource)) {
    throw new AppError("Unknown master resource", 404);
  }

  return definitions[resource];
}

// ------------------------------------
// RECORD ID VALIDATION
// ------------------------------------

function parseRecordId(def, rawId) {
  // SQL Server BIGINT
  if (def.idType === "BigInt") {
    const id = String(rawId);

    if (!/^[1-9]\d*$/.test(id)) {
      throw new AppError("Invalid record ID");
    }

    return id;
  }

  // SQL Server INT
  const id = Number(rawId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid record ID");
  }

  return id;
}

function getRecordIdSqlType(def) {
  return def.idType === "BigInt" ? sql.BigInt : sql.Int;
}

// ------------------------------------
// PAYLOAD VALIDATION
// ------------------------------------

function validatePayload(def, body, partial = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError("A JSON request body is required");
  }

  const allowed = new Set(def.fields);

  const unknown = Object.keys(body).filter(
    (key) => !allowed.has(key)
  );

  if (unknown.length) {
    throw new AppError(
      `Unsupported field(s): ${unknown.join(", ")}`
    );
  }

  if (!partial) {
    const missing = def.required.filter(
      (field) =>
        body[field] === undefined ||
        body[field] === null ||
        String(body[field]).trim() === ""
    );

    if (missing.length) {
      throw new AppError(
        `Required field(s): ${missing.join(", ")}`
      );
    }
  }

  for (const [key, value] of Object.entries(body)) {
    if (typeof value === "string" && value.length > 4000) {
      throw new AppError(`${key} is too long`);
    }

    if (typeof value === "number" && !Number.isFinite(value)) {
      throw new AppError(`${key} must be a valid number`);
    }

    if (value === "") {
      body[key] = null;
    }
  }
}

// ------------------------------------
// SQL VALUE BINDING
// ------------------------------------

function bindValue(request, key, value, typeHint = null) {
  // NULL values
  if (value === null || value === undefined) {
    switch (typeHint) {
      case "Int":
        request.input(key, sql.Int, null);
        break;

      case "BigInt":
        request.input(key, sql.BigInt, null);
        break;

      case "Decimal":
        request.input(key, sql.Decimal(18, 4), null);
        break;

      case "Date":
        request.input(key, sql.Date, null);
        break;

      case "Bit":
        request.input(key, sql.Bit, null);
        break;

      default:
        request.input(key, sql.NVarChar(sql.MAX), null);
    }

    return;
  }

  // Explicit SQL types from masterDefinitions.js
  switch (typeHint) {
    case "Int":
      request.input(key, sql.Int, Number(value));
      return;

    case "BigInt":
      request.input(key, sql.BigInt, String(value));
      return;

    case "Decimal":
      request.input(key, sql.Decimal(18, 4), Number(value));
      return;

    case "Date":
      request.input(key, sql.Date, value);
      return;

    case "Bit":
      request.input(key, sql.Bit, Boolean(value));
      return;
  }

  // Automatic fallback for existing masters
  if (typeof value === "boolean") {
    request.input(key, sql.Bit, value);
  } else if (typeof value === "number") {
    request.input(key, sql.Decimal(18, 4), value);
  } else {
    request.input(key, sql.NVarChar(sql.MAX), value);
  }
}

// ------------------------------------
// GET ALL RECORDS
// ------------------------------------

export async function list(req, res) {
  const def = getDefinition(req.params.resource);
  const pool = await getPool();

  const search = String(req.query.search || "").trim();
  const request = pool.request();

  let where = "";

  if (search && def.search?.length) {
    request.input(
      "search",
      sql.NVarChar(200),
      `%${search}%`
    );

    where =
      "WHERE " +
      def.search
        .map((field) => `[${field}] LIKE @search`)
        .join(" OR ");
  }

  const result = await request.query(
    `SELECT *
     FROM ${def.table}
     ${where}
     ORDER BY [${def.id}] DESC`
  );

  res.json({
    success: true,
    count: result.recordset.length,
    data: result.recordset
  });
}

// ------------------------------------
// GET RECORD BY ID
// ------------------------------------

export async function getOne(req, res) {
  const def = getDefinition(req.params.resource);
  const id = parseRecordId(def, req.params.id);

  const pool = await getPool();

  const result = await pool.request()
    .input("id", getRecordIdSqlType(def), id)
    .query(
      `SELECT *
       FROM ${def.table}
       WHERE [${def.id}] = @id`
    );

  if (!result.recordset.length) {
    throw new AppError("Record not found", 404);
  }

  res.json({
    success: true,
    data: result.recordset[0]
  });
}

// ------------------------------------
// CREATE RECORD
// ------------------------------------

export async function create(req, res) {
  const def = getDefinition(req.params.resource);

  validatePayload(def, req.body);

  const pool = await getPool();

  const fields = def.fields.filter(
    (field) => req.body[field] !== undefined
  );

  if (!fields.length) {
    throw new AppError("No supported fields supplied");
  }

  const request = pool.request();

  fields.forEach((field) => {
    bindValue(
      request,
      field,
      req.body[field],
      def.fieldTypes?.[field] || null
    );
  });

  const columns = fields
    .map((field) => `[${field}]`)
    .join(", ");

  const params = fields
    .map((field) => `@${field}`)
    .join(", ");

  const result = await request.query(
    `INSERT INTO ${def.table} (${columns})
     OUTPUT INSERTED.*
     VALUES (${params})`
  );

  res.status(201).json({
    success: true,
    message: "Record created",
    data: result.recordset[0]
  });
}

// ------------------------------------
// UPDATE RECORD
// ------------------------------------

export async function update(req, res) {
  const def = getDefinition(req.params.resource);
  const id = parseRecordId(def, req.params.id);

  validatePayload(def, req.body, true);

  const fields = def.fields.filter(
    (field) => req.body[field] !== undefined
  );

  if (!fields.length) {
    throw new AppError("No supported fields supplied");
  }

  const pool = await getPool();

  const request = pool.request();

  request.input(
    "id",
    getRecordIdSqlType(def),
    id
  );

  fields.forEach((field) => {
    bindValue(
      request,
      field,
      req.body[field],
      def.fieldTypes?.[field] || null
    );
  });

  const setClause = fields
    .map((field) => `[${field}] = @${field}`)
    .join(", ");

  const result = await request.query(
    `UPDATE ${def.table}
     SET ${setClause}
     OUTPUT INSERTED.*
     WHERE [${def.id}] = @id`
  );

  if (!result.recordset.length) {
    throw new AppError("Record not found", 404);
  }

  res.json({
    success: true,
    message: "Record updated",
    data: result.recordset[0]
  });
}

// ------------------------------------
// DELETE RECORD
// ------------------------------------

export async function remove(req, res) {
  const def = getDefinition(req.params.resource);
  const id = parseRecordId(def, req.params.id);

  const pool = await getPool();

  const result = await pool.request()
    .input(
      "id",
      getRecordIdSqlType(def),
      id
    )
    .query(
      `DELETE FROM ${def.table}
       OUTPUT DELETED.[${def.id}] AS id
       WHERE [${def.id}] = @id`
    );

  if (!result.recordset.length) {
    throw new AppError("Record not found", 404);
  }

  res.json({
    success: true,
    message: "Record deleted",
    id: result.recordset[0].id
  });
}
