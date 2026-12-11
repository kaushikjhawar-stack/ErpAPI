const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api').replace(/\/$/, '');
const COSTING_URL = `${API_BASE_URL}/costing`;

export const DEFAULT_LABOUR_BREAKDOWN = {
  cuttingCharges: '0.00', skivingCharges: '0.00', splittingCharges: '0.00',
  fabricationCharges: '0.00', embossingCharges: '0.00', otherCharges: '0.00',
  extraCharges: '0.00', miscCharges: '0.00', otherOperationRates: {},
};

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || payload.error || `Request failed (${response.status})`);
  }
  return payload?.data ?? payload;
}

const unwrapRows = (data) => Array.isArray(data) ? data :
  data?.costings ?? data?.records ?? data?.data ?? [];
const asNumber = (v) => Number.isFinite(Number(v)) ? Number(v) : 0;

function fromApi(row = {}) {
  const labourRows = Array.isArray(row.labour) ? row.labour : [];
  const labourBreakdown = { ...DEFAULT_LABOUR_BREAKDOWN };
  labourRows.forEach((item) => { labourBreakdown[item.charge_key] = String(item.amount ?? 0); });
  const charges = row.charges || {};
  const materials = (row.materials || []).map((m) => ({
    id: m.costing_material_id,
    materialId: m.material_id,
    itemCode: m.item_code || '', itemName: m.item_name || '',
    hsnCode: m.hsn_code || '', uom: m.uom || '',
    qty: String(m.quantity ?? 0), rate: String(m.rate ?? 0),
    specification: m.specification || '', measurementData: (() => { try { return typeof m.measurement_data === 'string' ? JSON.parse(m.measurement_data) : (m.measurement_data || null); } catch { return null; } })(),
  }));
  return {
    ...row,
    id: row.costing_id ?? row.id,
    costingNo: row.costing_no || '',
    styleId: row.style_id ?? null,
    styleNo: row.style_code || row.style_no || '',
    styleName: row.style_name || '',
    buyerId: row.buyer_id ?? null,
    buyerCode: row.buyer_code || '', buyerName: row.buyer_name || '',
    buyerStyleNo: row.buyer_style_no || '',
    costingType: row.costing_type || 'Production',
    costingDate: row.costing_date || '',
    orderQuantity: String(row.order_quantity ?? 0),
    approvalStatus: row.approval_status || 'Draft',
    materials,
    packingItems: (row.packingItems || []).map((x) => ({ id: x.packing_item_id, itemCode: x.item_code || '', itemName: x.item_name || '', hsnCode: x.hsn_code || '', uom: x.uom || '', qty: String(x.quantity ?? 0), rate: String(x.rate ?? 0), specification: x.specification || '' })),
    labourBreakdown,
    labourCharges: String(row.labour_total ?? labourRows.reduce((t, x) => t + asNumber(x.amount), 0)),
    packingPercent: String(charges.packing_percent ?? 0),
    packingValue: String(charges.packing_value ?? row.packing_value ?? 0),
    escalationPercent: String(charges.escalation_percent ?? 0),
    overheadPercent: String(charges.overhead_percent ?? 0),
    profitPercent: String(charges.profit_percent ?? 0),
    commissionPercent: String(row.commission_percent ?? 0),
    transportPercent: String(charges.transport_handling_percent ?? 0),
    insurancePercent: String(charges.insurance_percent ?? 0),
    currencyId: row.currency_id ?? null,
    currency: row.currency_code || row.currency_name || 'INR',
    conversionRate: String(row.conversion_rate ?? 1),
    weightKg: String(row.weight_kg ?? 0),
    freightRatePerKg: String(row.freight_rate_per_kg ?? 0),
    dispatchMode: row.dispatch_mode || 'Air',
    color: row.colour || '', leather: row.leather || '',
    technicalRemark: row.technical_remark || row.remarks || '',
    version: row.version || 1,
  };
}

function toHeader(form, user = {}) {
  return {
    costing_no: form.costingNo || undefined,
    style_id: form.styleId ? Number(form.styleId) : null,
    buyer_id: form.buyerId ? Number(form.buyerId) : null,
    currency_id: form.currencyId ? Number(form.currencyId) : null,
    location_id: form.locationId ? Number(form.locationId) : null,
    buyer_style_no: form.buyerStyleNo || null,
    costing_type: form.costingType || 'Production',
    costing_date: form.costingDate || new Date().toISOString().slice(0, 10),
    order_quantity: asNumber(form.orderQuantity),
    commission_percent: asNumber(form.commissionPercent),
    conversion_rate: asNumber(form.conversionRate) || 1,
    weight_kg: asNumber(form.weightKg),
    freight_rate_per_kg: asNumber(form.freightRatePerKg),
    dispatch_mode: form.dispatchMode || 'Air',
    colour: form.color || null, leather: form.leather || null,
    technical_remark: form.technicalRemark || null,
    remarks: form.technicalRemark || null,
    created_by: user?.name || user?.email || user?.username || null,
    updated_by: user?.name || user?.email || user?.username || null,
  };
}

function toMaterial(row) {
  return {
    material_id: row.materialId ? Number(row.materialId) : null,
    item_code: row.itemCode || '', item_name: row.itemName || '',
    hsn_code: row.hsnCode || null, specification: row.specification || null,
    measurement_data: row.measurementData || null,
    uom: row.uom || null, quantity: asNumber(row.qty ?? row.quantity),
    rate: asNumber(row.rate), wastage_percent: asNumber(row.wastagePercent),
  };
}

function toLabourRows(form) {
  const b = form.labourBreakdown || {};
  const keys = ['cuttingCharges','skivingCharges','splittingCharges','fabricationCharges',
    'embossingCharges','otherCharges','extraCharges','miscCharges'];
  const rows = keys.map((key) => ({
    charge_key: key, description: key.replace(/([A-Z])/g, ' $1'), amount: asNumber(b[key]),
  }));
  // Preserve a manually entered total while keeping the operation breakdown rows.
  const enteredTotal = asNumber(form.labourCharges);
  const breakdownTotal = rows.reduce((sum, row) => sum + row.amount, 0);
  if (enteredTotal > 0 && Math.abs(enteredTotal - breakdownTotal) > 0.009) {
    const extra = rows.find((row) => row.charge_key === 'extraCharges');
    extra.amount = Math.max(0, extra.amount + enteredTotal - breakdownTotal);
  }
  return rows;
}

function toCharges(form) {
  const calc = form.calculated || {};
  return {
    packing_percent: asNumber(form.packingPercent), packing_value: asNumber(form.packingValue),
    escalation_percent: asNumber(form.escalationPercent), escalation_value: asNumber(calc.escalationValue),
    overhead_percent: asNumber(form.overheadPercent), overhead_value: asNumber(calc.overheadValue),
    bank_misc_percent: asNumber(form.bankMiscPercent), bank_misc_value: asNumber(form.bankMiscValue),
    transport_handling_percent: asNumber(form.transportPercent), transport_handling_value: asNumber(calc.transportValue),
    profit_percent: asNumber(form.profitPercent), profit_value: asNumber(calc.profitValue),
    freight_amount: asNumber(form.weightKg) * asNumber(form.freightRatePerKg),
    insurance_percent: asNumber(form.insurancePercent), insurance_value: asNumber(calc.insuranceValue),
  };
}

export async function getCostingSheets() {
  return unwrapRows(await request(COSTING_URL));
}
export async function getCostingSheet(id) {
  if (!id) throw new Error('Costing ID is required.');
  return request(`${COSTING_URL}/${encodeURIComponent(id)}`);
}
export async function getCostingSheetById(id) {
  return fromApi(await getCostingSheet(id));
}
export async function createCostingSheet(data) {
  return request(COSTING_URL, { method: 'POST', body: JSON.stringify(data) });
}
export async function updateCostingSheet(id, data) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) });
}
export async function deleteCostingSheet(id) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
export async function addCostingMaterial(id, data) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}/materials`, { method: 'POST', body: JSON.stringify(data) });
}
export async function deleteCostingMaterial(id, materialId) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}/materials/${encodeURIComponent(materialId)}`, { method: 'DELETE' });
}
export async function saveCostingPackingItems(id, items) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}/packing-items`, { method: 'PUT', body: JSON.stringify({ items }) });
}
export async function saveCostingLabour(id, labour) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}/labour`, { method: 'PUT', body: JSON.stringify({ labour }) });
}
export async function saveCostingCharges(id, charges) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}/charges`, { method: 'PUT', body: JSON.stringify(charges) });
}
export async function calculateCosting(id) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}/calculate`, { method: 'POST' });
}
export async function approveCosting(id, data = {}) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}/approve`, { method: 'PATCH', body: JSON.stringify(data) });
}
export async function getCostingReport(id) {
  return request(`${COSTING_URL}/${encodeURIComponent(id)}/report`);
}
export function canApproveCosting(user) {
  const role = String(user?.role || user?.userRole || '').toLowerCase();
  return ['admin', 'administrator', 'manager', 'owner'].includes(role) || user?.permissions?.includes?.('costing.approve');
}

export async function saveCostingSheet(form, user = {}) {
  const header = toHeader(form, user);
  let record;
  if (form.id) record = await updateCostingSheet(form.id, header);
  else record = await createCostingSheet(header);
  const id = record?.costing_id ?? record?.id ?? form.id;
  if (!id) throw new Error('The server did not return a costing ID.');

  const existing = await getCostingSheet(id);
  for (const oldRow of (existing.materials || [])) {
    await deleteCostingMaterial(id, oldRow.costing_material_id);
  }
  for (const row of (form.materials || [])) {
    const material = toMaterial(row);
    if (material.item_code && material.item_name) await addCostingMaterial(id, material);
  }
  await saveCostingPackingItems(id, (form.packingItems || []).map((row) => ({ item_code: row.itemCode, item_name: row.itemName, hsn_code: row.hsnCode, uom: row.uom, quantity: asNumber(row.qty), rate: asNumber(row.rate), specification: row.specification })));
  await saveCostingLabour(id, toLabourRows(form));
  await saveCostingCharges(id, toCharges(form));
  await calculateCosting(id);
  return getCostingSheetById(id);
}

export async function approveCostingSheet(id, user = {}) {
  await approveCosting(id, { status: 'Approved', approved_by: user?.name || user?.email || user?.username || null });
  return getCostingSheetById(id);
}
export async function setDraftCostingSheet(id) {
  await approveCosting(id, { status: 'Draft' });
  return getCostingSheetById(id);
}
export async function reviseCostingSheet(id, user = {}) {
  const current = await getCostingSheetById(id);
  const revised = { ...current, id: null, costingNo: '', approvalStatus: 'Draft' };
  return saveCostingSheet(revised, user);
}
