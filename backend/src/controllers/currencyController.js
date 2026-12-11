import { getPool, sql } from '../config/db.js';

const baseSql = `SELECT currency_id, currency_name, conversion_rate_inr, is_active, created_at FROM dbo.currencies`;

export async function listCurrencies(req,res,next) {
  try { const pool=await getPool(); const r=await pool.request().query(`${baseSql} ORDER BY currency_id DESC`); res.json({success:true,data:r.recordset}); }
  catch(e){next(e);}
}
export async function getCurrency(req,res,next) {
  try {
    const id=Number(req.params.id);
    if(!Number.isInteger(id)||id<=0) return res.status(400).json({success:false,message:'Invalid currency ID.'});
    const p=await getPool(); const r=await p.request().input('id',sql.Int,id).query(`${baseSql} WHERE currency_id=@id`);
    if(!r.recordset.length) return res.status(404).json({success:false,message:'Currency not found.'});
    res.json({success:true,data:r.recordset[0]});
  } catch(e){next(e);}
}
export async function createCurrency(req,res,next) {
  try {
    const name=String(req.body.currency_name??req.body.currency??'').trim();
    const rate=Number(req.body.conversion_rate_inr??req.body.conversionRate??0);
    if(!name) return res.status(400).json({success:false,message:'Currency is required.'});
    if(!Number.isFinite(rate)||rate<0) return res.status(400).json({success:false,message:'Conversion rate must be a non-negative number.'});
    const p=await getPool(); const r=await p.request().input('name',sql.NVarChar(80),name).input('rate',sql.Decimal(18,6),rate)
      .query(`INSERT INTO dbo.currencies(currency_name,conversion_rate_inr,is_active) OUTPUT INSERTED.* VALUES(@name,@rate,1)`);
    res.status(201).json({success:true,message:'Currency created successfully.',data:r.recordset[0]});
  } catch(e) {
    if(e.number===2627||e.number===2601) return res.status(409).json({success:false,message:'Currency already exists.'});
    next(e);
  }
}
export async function updateCurrency(req,res,next) {
  try {
    const id=Number(req.params.id), name=String(req.body.currency_name??req.body.currency??'').trim(), rate=Number(req.body.conversion_rate_inr??req.body.conversionRate??0);
    if(!Number.isInteger(id)||id<=0) return res.status(400).json({success:false,message:'Invalid currency ID.'});
    if(!name) return res.status(400).json({success:false,message:'Currency is required.'});
    if(!Number.isFinite(rate)||rate<0) return res.status(400).json({success:false,message:'Conversion rate must be a non-negative number.'});
    const p=await getPool(); const r=await p.request().input('id',sql.Int,id).input('name',sql.NVarChar(80),name).input('rate',sql.Decimal(18,6),rate)
      .query(`UPDATE dbo.currencies SET currency_name=@name,conversion_rate_inr=@rate WHERE currency_id=@id; SELECT @@ROWCOUNT AS affectedRows;`);
    if(!r.recordset[0]?.affectedRows) return res.status(404).json({success:false,message:'Currency not found.'});
    const saved=await p.request().input('id',sql.Int,id).query(`${baseSql} WHERE currency_id=@id`);
    res.json({success:true,message:'Currency updated successfully.',data:saved.recordset[0]});
  } catch(e){ if(e.number===2627||e.number===2601) return res.status(409).json({success:false,message:'Currency already exists.'}); next(e); }
}
export async function deleteCurrency(req,res,next) {
  try {
    const id=Number(req.params.id); if(!Number.isInteger(id)||id<=0) return res.status(400).json({success:false,message:'Invalid currency ID.'});
    const p=await getPool(); const r=await p.request().input('id',sql.Int,id).query(`UPDATE dbo.currencies SET is_active=0 WHERE currency_id=@id; SELECT @@ROWCOUNT AS affectedRows;`);
    if(!r.recordset[0]?.affectedRows) return res.status(404).json({success:false,message:'Currency not found.'});
    res.json({success:true,message:'Currency deactivated successfully.'});
  } catch(e){next(e);}
}
