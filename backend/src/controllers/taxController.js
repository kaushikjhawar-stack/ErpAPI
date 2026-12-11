import { getPool, sql } from '../config/db.js';

const baseSql = `SELECT tax_id, tax_code, description, tax_percentage, tax_type, is_active, created_at FROM dbo.taxes`;

export async function listTaxes(req,res,next) {
  try { const p=await getPool(); const r=await p.request().query(`${baseSql} ORDER BY tax_id DESC`); res.json({success:true,data:r.recordset}); }
  catch(e){next(e);}
}
export async function getTax(req,res,next) {
  try {
    const id=Number(req.params.id); if(!Number.isInteger(id)||id<=0) return res.status(400).json({success:false,message:'Invalid tax ID.'});
    const p=await getPool(); const r=await p.request().input('id',sql.Int,id).query(`${baseSql} WHERE tax_id=@id`);
    if(!r.recordset.length) return res.status(404).json({success:false,message:'Tax not found.'});
    res.json({success:true,data:r.recordset[0]});
  } catch(e){next(e);}
}
export async function createTax(req,res,next) {
  try {
    const code=String(req.body.tax_code??req.body.code??'').trim();
    const description=String(req.body.description??'').trim();
    const percentage=Number(req.body.tax_percentage??req.body.percentage??0);
    const type=String(req.body.tax_type??req.body.type??'').trim();
    if(!code||!description||!type) return res.status(400).json({success:false,message:'Code, Description and Type are required.'});
    if(!Number.isFinite(percentage)||percentage<0||percentage>100) return res.status(400).json({success:false,message:'Tax percentage must be between 0 and 100.'});
    const p=await getPool(); const r=await p.request()
      .input('code',sql.NVarChar(30),code).input('description',sql.NVarChar(200),description)
      .input('percentage',sql.Decimal(9,4),percentage).input('type',sql.NVarChar(50),type)
      .query(`INSERT INTO dbo.taxes(tax_code,description,tax_percentage,tax_type,is_active) OUTPUT INSERTED.* VALUES(@code,@description,@percentage,@type,1)`);
    res.status(201).json({success:true,message:'Tax created successfully.',data:r.recordset[0]});
  } catch(e){ if(e.number===2627||e.number===2601) return res.status(409).json({success:false,message:'Tax Code already exists.'}); next(e); }
}
export async function updateTax(req,res,next) {
  try {
    const id=Number(req.params.id), code=String(req.body.tax_code??req.body.code??'').trim(), description=String(req.body.description??'').trim(), percentage=Number(req.body.tax_percentage??req.body.percentage??0), type=String(req.body.tax_type??req.body.type??'').trim();
    if(!Number.isInteger(id)||id<=0) return res.status(400).json({success:false,message:'Invalid tax ID.'});
    if(!code||!description||!type) return res.status(400).json({success:false,message:'Code, Description and Type are required.'});
    if(!Number.isFinite(percentage)||percentage<0||percentage>100) return res.status(400).json({success:false,message:'Tax percentage must be between 0 and 100.'});
    const p=await getPool(); const r=await p.request().input('id',sql.Int,id).input('code',sql.NVarChar(30),code).input('description',sql.NVarChar(200),description).input('percentage',sql.Decimal(9,4),percentage).input('type',sql.NVarChar(50),type)
      .query(`UPDATE dbo.taxes SET tax_code=@code,description=@description,tax_percentage=@percentage,tax_type=@type WHERE tax_id=@id; SELECT @@ROWCOUNT AS affectedRows;`);
    if(!r.recordset[0]?.affectedRows) return res.status(404).json({success:false,message:'Tax not found.'});
    const saved=await p.request().input('id',sql.Int,id).query(`${baseSql} WHERE tax_id=@id`);
    res.json({success:true,message:'Tax updated successfully.',data:saved.recordset[0]});
  } catch(e){if(e.number===2627||e.number===2601) return res.status(409).json({success:false,message:'Tax Code already exists.'});next(e);}
}
export async function deleteTax(req,res,next) {
  try {
    const id=Number(req.params.id); if(!Number.isInteger(id)||id<=0) return res.status(400).json({success:false,message:'Invalid tax ID.'});
    const p=await getPool(); const r=await p.request().input('id',sql.Int,id).query(`UPDATE dbo.taxes SET is_active=0 WHERE tax_id=@id; SELECT @@ROWCOUNT AS affectedRows;`);
    if(!r.recordset[0]?.affectedRows) return res.status(404).json({success:false,message:'Tax not found.'});
    res.json({success:true,message:'Tax deactivated successfully.'});
  } catch(e){next(e);}
}
