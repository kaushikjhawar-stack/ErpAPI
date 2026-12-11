import { getPool, sql } from '../config/db.js';

const selectSql = `
  SELECT location_id, location_code, location_name, address, is_active, created_at
  FROM dbo.locations
`;

export async function listLocations(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`${selectSql} ORDER BY location_id DESC`);
    res.json({ success: true, data: result.recordset });
  } catch (error) { next(error); }
}

export async function getLocation(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success:false, message:'Invalid location ID.' });
    const pool = await getPool();
    const result = await pool.request().input('id', sql.Int, id)
      .query(`${selectSql} WHERE location_id = @id`);
    if (!result.recordset.length) return res.status(404).json({ success:false, message:'Location not found.' });
    res.json({ success:true, data:result.recordset[0] });
  } catch (error) { next(error); }
}

export async function createLocation(req, res, next) {
  try {
    const code = String(req.body.location_code ?? req.body.locationCode ?? '').trim();
    const name = String(req.body.location_name ?? req.body.locationName ?? '').trim();
    const address = String(req.body.address ?? '').trim() || null;
    if (!code || !name) return res.status(400).json({ success:false, message:'Location Code and Location Name are required.' });
    const pool = await getPool();
    const result = await pool.request()
      .input('code', sql.NVarChar(40), code)
      .input('name', sql.NVarChar(200), name)
      .input('address', sql.NVarChar(1000), address)
      .query(`
        INSERT INTO dbo.locations (location_code, location_name, address, is_active)
        OUTPUT INSERTED.location_id, INSERTED.location_code, INSERTED.location_name, INSERTED.address, INSERTED.is_active, INSERTED.created_at
        VALUES (@code, @name, @address, 1)
      `);
    res.status(201).json({ success:true, message:'Location created successfully.', data:result.recordset[0] });
  } catch (error) {
    if (error.number === 2627 || error.number === 2601) return res.status(409).json({success:false,message:'Location Code already exists.'});
    next(error);
  }
}

export async function updateLocation(req, res, next) {
  try {
    const id = Number(req.params.id);
    const code = String(req.body.location_code ?? req.body.locationCode ?? '').trim();
    const name = String(req.body.location_name ?? req.body.locationName ?? '').trim();
    const address = String(req.body.address ?? '').trim() || null;
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({success:false,message:'Invalid location ID.'});
    if (!code || !name) return res.status(400).json({success:false,message:'Location Code and Location Name are required.'});
    const pool = await getPool();
    const result = await pool.request()
      .input('id', sql.Int, id)
      .input('code', sql.NVarChar(40), code)
      .input('name', sql.NVarChar(200), name)
      .input('address', sql.NVarChar(1000), address)
      .query(`
        UPDATE dbo.locations SET location_code=@code, location_name=@name, address=@address
        WHERE location_id=@id;
        SELECT @@ROWCOUNT AS affectedRows;
      `);
    if (!result.recordset[0]?.affectedRows) return res.status(404).json({success:false,message:'Location not found.'});
    const saved = await pool.request().input('id',sql.Int,id).query(`${selectSql} WHERE location_id=@id`);
    res.json({success:true,message:'Location updated successfully.',data:saved.recordset[0]});
  } catch (error) {
    if (error.number === 2627 || error.number === 2601) return res.status(409).json({success:false,message:'Location Code already exists.'});
    next(error);
  }
}

export async function deleteLocation(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({success:false,message:'Invalid location ID.'});
    const pool = await getPool();
    const result = await pool.request().input('id',sql.Int,id).query(`
      UPDATE dbo.locations SET is_active=0 WHERE location_id=@id;
      SELECT @@ROWCOUNT AS affectedRows;
    `);
    if (!result.recordset[0]?.affectedRows) return res.status(404).json({success:false,message:'Location not found.'});
    res.json({success:true,message:'Location deactivated successfully.'});
  } catch (error) { next(error); }
}
