
import { getStorageItem, setStorageItem } from '../utils/storage';
import api from '../config/api';

const STORAGE_PREFIX = 'erp_master_';

function getKey(moduleId) {
  return `${STORAGE_PREFIX}${moduleId}`;
}

// ============================================
// COMMON HELPERS
// ============================================

function getApiData(response, resourceName) {
  const data = response?.data?.data;
  if (data === undefined || data === null) {
    throw new Error(`Invalid ${resourceName} API response.`);
  }
  return data;
}

function numberOrZero(value) {
  if (value === '' || value === null || value === undefined) return 0;
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error('Invalid numeric value.');
  return number;
}

function nullableId(value) {
  if (value === '' || value === null || value === undefined) return null;
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Invalid database ID.');
  return id;
}

function ensureArray(data, resourceName) {
  if (!Array.isArray(data)) throw new Error(`${resourceName} API data must be an array.`);
  return data;
}

// ============================================
// GROUP MASTER
// ============================================

function mapGroupFromApi(row) {
  return {
    itemGroupId: row.item_group_id,
    groupCode: row.group_code ?? '',
    groupName: row.group_name ?? '',
    isActive: row.is_active
  };
}

function mapGroupToApi(record) {
  return {
    group_code: String(record.groupCode ?? '').trim(),
    group_name: String(record.groupName ?? '').trim()
  };
}

// ============================================
// RANGE MASTER
// ============================================

function mapRangeFromApi(row) {
  return {
    rangeId: row.range_id,
    rangeCode: row.range_code ?? '',
    rangeName: row.range_name ?? '',
    description: row.description ?? '',
    skivingRate: row.skiving_rate_per_piece ?? 0,
    splittingRate: row.splitting_rate_per_piece ?? 0,
    clickingRate: row.clicking_rate_per_piece ?? 0,
    embossingRate: row.embossing_rate_per_piece ?? 0,
    linningRate: row.lining_rate_per_piece ?? 0,
    stitchingRate: row.stitching_rate_per_piece ?? 0,
    finishingRate: row.finishing_rate_per_piece ?? 0,
    cuttingRatePerPart: row.cutting_rate_per_part ?? 0,
    gulcheKhurpaRate: row.gulche_khurpa_rate ?? 0,
    finalCuttingRate: row.final_cutting_rate ?? 0,
    isActive: row.is_active
  };
}

function mapRangeToApi(record) {
  return {
    range_code: String(record.rangeCode ?? '').trim(),
    range_name: String(record.rangeName ?? '').trim(),
    description: String(record.description ?? '').trim() || null,
    skiving_rate_per_piece: numberOrZero(record.skivingRate),
    splitting_rate_per_piece: numberOrZero(record.splittingRate),
    clicking_rate_per_piece: numberOrZero(record.clickingRate),
    embossing_rate_per_piece: numberOrZero(record.embossingRate),
    lining_rate_per_piece: numberOrZero(record.linningRate),
    stitching_rate_per_piece: numberOrZero(record.stitchingRate),
    finishing_rate_per_piece: numberOrZero(record.finishingRate),
    cutting_rate_per_part: numberOrZero(record.cuttingRatePerPart),
    gulche_khurpa_rate: numberOrZero(record.gulcheKhurpaRate),
    final_cutting_rate: numberOrZero(record.finalCuttingRate)
  };
}

// ============================================
// CATEGORY MASTER
// ============================================

function mapCategoryFromApi(row) {
  return {
    categoryId: row.category_id,
    categoryCode: row.category_code ?? '',
    categoryName: row.category_name ?? '',
    notes: row.description ?? '',
    isActive: row.is_active
  };
}

function mapCategoryToApi(record) {
  return {
    category_code: String(record.categoryCode ?? '').trim(),
    category_name: String(record.categoryName ?? '').trim(),
    description: String(record.notes ?? '').trim() || null
  };
}

// ============================================
// COLOUR MASTER
// ============================================

function mapColorFromApi(row) {
  return {
    colorId: row.colour_id,
    colorCode: row.colour_code ?? '',
    colorName: row.colour_name ?? '',
    isActive: row.is_active
  };
}

function mapColorToApi(record) {
  return {
    colour_code: String(record.colorCode ?? '').trim(),
    colour_name: String(record.colorName ?? '').trim()
  };
}

// ============================================
// STYLE MASTER
// ============================================

function mapStyleFromApi(row, ranges = [], categories = [], colors = []) {
  const range = ranges.find(item => Number(item.rangeId) === Number(row.range_id));
  const category = categories.find(item => Number(item.categoryId) === Number(row.category_id));
  const color = colors.find(item => Number(item.colorId) === Number(row.colour_id));

  return {
    styleId: String(row.style_id),
    styleNo: row.style_code ?? '',
    styleName: row.style_name ?? '',
    buyerStyleNo: '',
    styleDescription: row.description ?? '',
    rangeCode: range?.rangeCode ?? '',
    rangeName: range?.rangeName ?? '',
    rangeId: row.range_id ?? null,
    categoryCode: category?.categoryCode ?? '',
    categoryName: category?.categoryName ?? '',
    categoryId: row.category_id ?? null,
    colorCode: color?.colorCode ?? '',
    colorName: color?.colorName ?? '',
    colorId: row.colour_id ?? null,
    isActive: row.is_active
  };
}

async function getStyleLookupMaps() {
  const [rangeResponse, categoryResponse, colorResponse] = await Promise.all([
    api.get('/ranges'),
    api.get('/categories'),
    api.get('/colors')
  ]);

  return {
    ranges: ensureArray(getApiData(rangeResponse, 'Ranges'), 'Ranges').map(mapRangeFromApi),
    categories: ensureArray(getApiData(categoryResponse, 'Categories'), 'Categories').map(mapCategoryFromApi),
    colors: ensureArray(getApiData(colorResponse, 'Colors'), 'Colors').map(mapColorFromApi)
  };
}

async function mapStyleToApi(record) {
  const lookupMaps = await getStyleLookupMaps();

  function resolveLookup(records, code, id, codeField, idField, label) {
    const enteredCode = String(code ?? '').trim();
    if (!enteredCode) return nullableId(id);

    const found = records.find(
      item => String(item[codeField] ?? '').trim().toLowerCase() === enteredCode.toLowerCase()
    );

    if (!found) throw new Error(`${label} code "${enteredCode}" was not found in SQL Server.`);
    return found[idField];
  }

  return {
    style_code: String(record.styleNo ?? '').trim(),
    style_name: String(record.styleName ?? '').trim(),
    description: String(record.styleDescription ?? '').trim() || null,
    range_id: resolveLookup(lookupMaps.ranges, record.rangeCode, record.rangeId, 'rangeCode', 'rangeId', 'Range'),
    category_id: resolveLookup(lookupMaps.categories, record.categoryCode, record.categoryId, 'categoryCode', 'categoryId', 'Category'),
    colour_id: resolveLookup(lookupMaps.colors, record.colorCode, record.colorId, 'colorCode', 'colorId', 'Colour'),
    is_active: record.isActive === undefined ? true : Boolean(record.isActive)
  };
}

// ============================================
// MATERIALS MASTER
// ============================================

function mapMaterialFromApi(row, groups = [], colors = []) {
  const group = groups.find(item => Number(item.itemGroupId) === Number(row.item_group_id));
  const color = colors.find(item => Number(item.colorId) === Number(row.colour_id));

  return {
    materialId: String(row.material_id),
    itemCode: row.item_code ?? '',
    itemName: row.item_name ?? '',
    reference: row.reference ?? '',
    itemTypeId: row.item_type_id ?? null,
    itemType: '',
    itemGroupId: row.item_group_id ?? null,
    groupCode: group?.groupCode ?? '',
    groupName: group?.groupName ?? '',
    categoryId: row.category_id ?? null,
    locationId: row.location_id ?? null,
    location: '',
    colorId: row.colour_id ?? null,
    colorCode: color?.colorCode ?? '',
    colorName: color?.colorName ?? '',
    uomId: row.uom_id ?? null,
    uom: '',
    packagingId: row.packaging_id ?? null,
    areaSqrInch: String(row.area_sq_inch ?? 0),
    length: String(row.length_value ?? 0),
    openingStock: String(row.opening_stock ?? 0),
    openingRate: String(row.opening_rate ?? 0),
    openingValue: String(row.opening_value ?? 0),
    itemRate: String(row.item_rate ?? 0),
    gstPercent: String(row.gst_percent ?? 0),
    minStockLevel: String(row.min_stock_level ?? 0),
    maxStockLevel: String(row.max_stock_level ?? 0),
    wastagePercent: String(row.wastage_percent ?? 0),
    reorderLevel: String(row.reorder_level ?? 0),
    lastPurchaseDate: row.last_purchase_date ? String(row.last_purchase_date).slice(0, 10) : '',
    lastConsumptionDate: row.last_consumption_date ? String(row.last_consumption_date).slice(0, 10) : '',
    itemSpecification: '',
    hsnCode: row.hsn_code ?? '',
    narration: row.narration ?? '',
    picture: row.picture_path ?? '',
    isActive: row.is_active
  };
}

async function mapMaterialToApi(record) {
  const [groupResponse, colorResponse] = await Promise.all([
    api.get('/groups'),
    api.get('/colors')
  ]);

  const groups = ensureArray(getApiData(groupResponse, 'Groups'), 'Groups').map(mapGroupFromApi);
  const colors = ensureArray(getApiData(colorResponse, 'Colors'), 'Colors').map(mapColorFromApi);

  const group = groups.find(
    item => String(item.groupCode).trim().toLowerCase() === String(record.groupCode ?? '').trim().toLowerCase()
  );

  const color = colors.find(
    item => String(item.colorCode).trim().toLowerCase() === String(record.colorCode ?? '').trim().toLowerCase()
  );

  if (record.groupCode && !group) {
    throw new Error(`Group code "${record.groupCode}" was not found in SQL Server.`);
  }

  if (record.colorCode && !color) {
    throw new Error(`Color code "${record.colorCode}" was not found in SQL Server.`);
  }

  const picturePath = String(record.picture ?? '').trim();
  const safePicturePath = picturePath && !picturePath.startsWith('data:') ? picturePath : null;

  if (safePicturePath && safePicturePath.length > 500) {
    throw new Error('Picture path must be 500 characters or fewer.');
  }

  return {
    item_code: String(record.itemCode ?? '').trim(),
    item_name: String(record.itemName ?? '').trim(),
    reference: String(record.reference ?? '').trim() || null,
    item_type_id: nullableId(record.itemTypeId),
    item_group_id: group?.itemGroupId ?? nullableId(record.itemGroupId),
    category_id: nullableId(record.categoryId),
    location_id: nullableId(record.locationId),
    colour_id: color?.colorId ?? nullableId(record.colorId),
    uom_id: nullableId(record.uomId),
    packaging_id: nullableId(record.packagingId),
    area_sq_inch: numberOrZero(record.areaSqrInch),
    length_value: numberOrZero(record.length),
    opening_stock: numberOrZero(record.openingStock),
    opening_rate: numberOrZero(record.openingRate),
    opening_value: numberOrZero(record.openingValue),
    item_rate: numberOrZero(record.itemRate),
    gst_percent: numberOrZero(record.gstPercent),
    min_stock_level: numberOrZero(record.minStockLevel),
    max_stock_level: numberOrZero(record.maxStockLevel),
    wastage_percent: numberOrZero(record.wastagePercent),
    reorder_level: numberOrZero(record.reorderLevel),
    last_purchase_date: record.lastPurchaseDate || null,
    last_consumption_date: record.lastConsumptionDate || null,
    item_specification: null,
    hsn_code: String(record.hsnCode ?? '').trim() || null,
    narration: String(record.narration ?? '').trim() || null,
    picture_path: safePicturePath,
    is_active: record.isActive === undefined ? true : Boolean(record.isActive)
  };
}

// ============================================
// DIVISION MASTER
// ============================================

function mapDivisionFromApi(row) {
  return {
    divisionId: row.division_id,
    divisionCode: row.division_code ?? '',
    divisionName: row.division_name ?? '',
    address: row.address ?? '',
    isActive: row.is_active
  };
}

function mapDivisionToApi(record) {
  return {
    division_code: String(record.divisionCode ?? '').trim(),
    division_name: String(record.divisionName ?? '').trim(),
    address: String(record.address ?? '').trim() || null
  };
}

// ============================================
// BUYER MASTER
// Uses the existing SQL Server buyer columns
// ============================================

function mapBuyerFromApi(row) {
  return {
    buyerId: row.buyer_id,
    code: row.buyer_code ?? '',
    name: row.buyer_name ?? '',
    contactPerson: row.contact_person ?? '',
    phone: row.phone ?? '',
    email: row.email ?? '',
    billingAddress: row.billing_address ?? '',
    deliveryAddress: row.delivery_address ?? '',
    gstinNo: row.gstin ?? '',
    paymentTerms: row.payment_terms ?? '',
    isActive: row.is_active
  };
}

function mapBuyerToApi(record) {
  return {
    buyer_code: String(record.code ?? record.buyerCode ?? '').trim(),
    buyer_name: String(record.name ?? record.buyerName ?? '').trim(),
    contact_person: String(record.contactPerson ?? '').trim() || null,
    phone: String(record.phone ?? record.telephoneNo ?? '').trim() || null,
    email: String(record.email ?? record.emailAddress ?? '').trim() || null,
    billing_address: String(record.billingAddress ?? record.address ?? '').trim() || null,
    delivery_address: String(record.deliveryAddress ?? '').trim() || null,
    gstin: String(record.gstinNo ?? record.gstin ?? '').trim() || null,
    payment_terms: String(record.paymentTerms ?? '').trim() || null,
    is_active: record.isActive === undefined ? true : Boolean(record.isActive)
  };
}

// ============================================
// SUPPLIER MASTER
// Uses the existing SQL Server supplier columns
// ============================================

function mapSupplierFromApi(row) {
  return {
    supplierId: row.supplier_id,
    supplierCode: row.supplier_code ?? '',
    supplierName: row.supplier_name ?? '',
    contactPerson: row.contact_person ?? '',
    telephoneNo: row.phone ?? '',
    emailAddress: row.email ?? '',
    address: row.address ?? '',
    gstinNo: row.gstin ?? '',
    paymentTerms: row.payment_terms ?? '',
    status: row.is_active === false ? 'Non-Active' : 'Active',
    isActive: row.is_active
  };
}

function mapSupplierToApi(record) {
  return {
    supplier_code: String(record.supplierCode ?? '').trim(),
    supplier_name: String(record.supplierName ?? '').trim(),
    contact_person: String(record.contactPerson ?? '').trim() || null,
    phone: String(record.telephoneNo ?? record.phone ?? '').trim() || null,
    email: String(record.emailAddress ?? record.email ?? '').trim() || null,
    address: String(record.address ?? '').trim() || null,
    gstin: String(record.gstinNo ?? record.gstin ?? '').trim() || null,
    payment_terms: String(record.paymentTerms ?? '').trim() || null,
    is_active: record.isActive === undefined
      ? record.status !== 'Non-Active'
      : Boolean(record.isActive)
  };
}

// ============================================
// CONTRACTOR MASTER
// Uses the existing SQL Server contractor columns
// ============================================

function mapContractorFromApi(row) {
  return {
    contractorId: row.contractor_id,
    contractorCode: row.contractor_code ?? '',
    contractorName: row.contractor_name ?? '',
    address: row.address ?? ''
  };
}

function mapContractorToApi(record) {
  return {
    contractor_code: String(record.contractorCode ?? '').trim(),
    contractor_name: String(record.contractorName ?? '').trim(),
    address: String(record.address ?? '').trim() || null
  };
}

// ------------------------------------
// MACHINE & OTHER OPERATORS: SQL SERVER MAPPING
// ------------------------------------

function mapMachineOperatorFromApi(row) {
  return {
    machineOperatorId: row.machine_operator_id,

    operatorCode: row.operator_code ?? '',
    operatorName: row.operator_name ?? '',
    address: row.address ?? '',
    telephoneNo: row.phone ?? '',

    operationType: row.operation_type ?? '',

    contractorCode: row.contractor_code ?? '',
    contractorName: row.contractor_name ?? '',

    panNo: row.pan_number ?? '',
    voterCardNo: row.voter_card_number ?? '',
    aadharNo: row.aadhaar_number ?? '',

    acHolderName: row.account_holder_name ?? '',
    accountNo: row.bank_account_number ?? '',
    bankName: row.bank_name ?? '',
    branch: row.bank_branch ?? '',
    ifscCode: row.ifsc_code ?? '',

    printPaymentVoucher: Boolean(row.print_payment_voucher),

    status: row.status ?? 'Active',
  };
}

function mapMachineOperatorToApi(record) {
  return {
    operator_code: String(record.operatorCode ?? '').trim(),

    operator_name: String(record.operatorName ?? '').trim(),

    address: String(record.address ?? '').trim() || null,

    phone: String(record.telephoneNo ?? '').trim() || null,

    operation_type: String(record.operationType ?? '').trim() || null,

    contractor_code: String(record.contractorCode ?? '').trim() || null,

    pan_number: String(record.panNo ?? '').trim() || null,

    voter_card_number: String(record.voterCardNo ?? '').trim() || null,

    aadhaar_number: String(record.aadharNo ?? '').trim() || null,

    account_holder_name: String(record.acHolderName ?? '').trim() || null,

    bank_account_number: String(record.accountNo ?? '').trim() || null,

    bank_name: String(record.bankName ?? '').trim() || null,

    bank_branch: String(record.branch ?? '').trim() || null,

    ifsc_code: String(record.ifscCode ?? '').trim() || null,

    print_payment_voucher: Boolean(record.printPaymentVoucher),

    status: record.status === 'Inactive' ? 'Inactive' : 'Active',
  };
}


// ============================================
// LABOUR MASTER
// Uses dbo.labours with labour_types, contractors and locations lookups.
// The Labour backend controller accepts camelCase request fields.
// ============================================

function mapLabourFromApi(row) {
  return {
    labourId: row.labourId ?? row.labour_id,
    labourCode: row.labourCode ?? row.labour_code ?? '',
    labourName: row.labourName ?? row.labour_name ?? '',
    labourTypeId: row.labourTypeId ?? row.labour_type_id ?? null,
    labourType: row.labourType ?? row.labour_type ?? row.labour_type_name ?? '',
    contractorId: row.contractorId ?? row.contractor_id ?? null,
    contractorCode: row.contractorCode ?? row.contractor_code ?? '',
    contractorName: row.contractorName ?? row.contractor_name ?? '',
    phone: row.phone ?? row.telephoneNo ?? '',
    telephoneNo: row.telephoneNo ?? row.phone ?? '',
    address: row.address ?? '',
    contactPerson: row.contactPerson ?? row.contact_person ?? '',
    panNo: row.panNo ?? row.pan_number ?? '',
    voterCardNo: row.voterCardNo ?? row.voter_card_number ?? '',
    aadharNo: row.aadharNo ?? row.aadhaar_number ?? '',
    gstinNo: row.gstinNo ?? row.gstin ?? '',
    stateCode: row.stateCode ?? row.state_code ?? '',
    commissionRate: String(row.commissionRate ?? row.commission_rate ?? 0),
    fabricatorCategory: row.fabricatorCategory ?? row.fabricator_category ?? '',
    fabricatorRateType: row.fabricatorRateType ?? row.fabricator_rate_type ?? '',
    acHolderName: row.acHolderName ?? row.account_holder_name ?? '',
    accountNo: row.accountNo ?? row.bank_account_number ?? '',
    bankName: row.bankName ?? row.bank_name ?? '',
    branch: row.branch ?? row.bank_branch ?? '',
    ifscCode: row.ifscCode ?? row.ifsc_code ?? '',
    locationId: row.locationId ?? row.location_id ?? null,
    locationCode: row.locationCode ?? row.location_code ?? '',
    locationName: row.locationName ?? row.location_name ?? '',
    joinedOn: row.joinedOn ?? row.joined_on ?? '',
    status: (row.status === 'Inactive' || row.status === 'Non-Active')
      ? 'Non-Active'
      : (row.status ?? 'Active'),
  };
}

function mapLabourToApi(record) {
  return {
    labourCode: String(record.labourCode ?? '').trim(),
    labourName: String(record.labourName ?? '').trim(),
    labourType: String(record.labourType ?? record.labourTypeName ?? '').trim() || null,
    contractorCode: String(record.contractorCode ?? '').trim() || null,
    telephoneNo: String(record.telephoneNo ?? record.phone ?? '').trim() || null,
    address: String(record.address ?? '').trim() || null,
    contactPerson: String(record.contactPerson ?? '').trim() || null,
    panNo: String(record.panNo ?? '').trim() || null,
    voterCardNo: String(record.voterCardNo ?? '').trim() || null,
    aadharNo: String(record.aadharNo ?? '').trim() || null,
    gstinNo: String(record.gstinNo ?? '').trim() || null,
    stateCode: String(record.stateCode ?? '').trim() || null,
    commissionRate: numberOrZero(record.commissionRate),
    fabricatorCategory: String(record.fabricatorCategory ?? '').trim() || null,
    fabricatorRateType: String(record.fabricatorRateType ?? '').trim() || null,
    acHolderName: String(record.acHolderName ?? '').trim() || null,
    accountNo: String(record.accountNo ?? '').trim() || null,
    bankName: String(record.bankName ?? '').trim() || null,
    branch: String(record.branch ?? '').trim() || null,
    ifscCode: String(record.ifscCode ?? '').trim() || null,
    locationCode: String(record.locationCode ?? '').trim() || null,
    joinedOn: record.joinedOn || null,
    status: record.status === 'Non-Active' || record.status === 'Inactive'
      ? 'Inactive'
      : 'Active',
  };
}

// ============================================
// LOCATION MASTER
// ============================================
function mapLocationFromApi(row) {
  return {
    locationId: row.location_id ?? row.locationId,
    locationCode: row.location_code ?? row.locationCode ?? '',
    locationName: row.location_name ?? row.locationName ?? '',
    address: row.address ?? '',
    isActive: row.is_active ?? row.isActive ?? true,
  };
}
function mapLocationToApi(record) {
  return {
    location_code: String(record.locationCode ?? '').trim(),
    location_name: String(record.locationName ?? '').trim(),
    address: String(record.address ?? '').trim() || null,
  };
}

// ============================================
// CURRENCY MASTER
// ============================================
function mapCurrencyFromApi(row) {
  return {
    currencyId: row.currency_id ?? row.currencyId,
    currency: row.currency_name ?? row.currency ?? '',
    currencyName: row.currency_name ?? row.currencyName ?? row.currency ?? '',
    conversionRate: String(row.conversion_rate_inr ?? row.conversionRate ?? 0),
    isActive: row.is_active ?? row.isActive ?? true,
  };
}
function mapCurrencyToApi(record) {
  return {
    currency_name: String(record.currency ?? record.currencyName ?? '').trim(),
    conversion_rate_inr: numberOrZero(record.conversionRate),
  };
}

// ============================================
// TAX MASTER
// ============================================
function mapTaxFromApi(row) {
  return {
    taxId: row.tax_id ?? row.taxId,
    code: row.tax_code ?? row.code ?? '',
    description: row.description ?? '',
    percentage: String(row.tax_percentage ?? row.percentage ?? 0),
    type: row.tax_type ?? row.type ?? '',
    isActive: row.is_active ?? row.isActive ?? true,
  };
}
function mapTaxToApi(record) {
  return {
    tax_code: String(record.code ?? '').trim(),
    description: String(record.description ?? '').trim(),
    tax_percentage: numberOrZero(record.percentage),
    tax_type: String(record.type ?? '').trim(),
  };
}

// ============================================
// GET ALL RECORDS
// ============================================

export async function getRecords(moduleId) {
  if (moduleId === 'location') {
    const response = await api.get('/locations');
    return ensureArray(getApiData(response, 'Locations'), 'Locations').map(mapLocationFromApi);
  }
  if (moduleId === 'currency') {
    const response = await api.get('/currencies');
    return ensureArray(getApiData(response, 'Currencies'), 'Currencies').map(mapCurrencyFromApi);
  }
  if (moduleId === 'tax') {
    const response = await api.get('/taxes');
    return ensureArray(getApiData(response, 'Taxes'), 'Taxes').map(mapTaxFromApi);
  }

  if (moduleId === 'group') {
    const response = await api.get('/groups');
    return ensureArray(getApiData(response, 'Groups'), 'Groups').map(mapGroupFromApi);
  }

  if (moduleId === 'range') {
    const response = await api.get('/ranges');
    return ensureArray(getApiData(response, 'Ranges'), 'Ranges').map(mapRangeFromApi);
  }

  if (moduleId === 'category') {
    const response = await api.get('/categories');
    return ensureArray(getApiData(response, 'Categories'), 'Categories').map(mapCategoryFromApi);
  }

  if (moduleId === 'colors') {
    const response = await api.get('/colors');
    return ensureArray(getApiData(response, 'Colors'), 'Colors').map(mapColorFromApi);
  }

  if (moduleId === 'style') {
    const [styleResponse, lookupMaps] = await Promise.all([
      api.get('/styles'),
      getStyleLookupMaps()
    ]);

    const rows = ensureArray(getApiData(styleResponse, 'Styles'), 'Styles');
    return rows.map(row =>
      mapStyleFromApi(row, lookupMaps.ranges, lookupMaps.categories, lookupMaps.colors)
    );
  }

  if (moduleId === 'materials') {
    const [materialResponse, groupResponse, colorResponse] = await Promise.all([
      api.get('/materials'),
      api.get('/groups'),
      api.get('/colors')
    ]);

    const rows = ensureArray(getApiData(materialResponse, 'Materials'), 'Materials');
    const groups = ensureArray(getApiData(groupResponse, 'Groups'), 'Groups').map(mapGroupFromApi);
    const colors = ensureArray(getApiData(colorResponse, 'Colors'), 'Colors').map(mapColorFromApi);

    return rows.map(row => mapMaterialFromApi(row, groups, colors));
  }

  if (moduleId === 'division') {
    const response = await api.get('/divisions');
    return ensureArray(getApiData(response, 'Divisions'), 'Divisions').map(mapDivisionFromApi);
  }

  if (moduleId === 'buyer') {
    const response = await api.get('/buyers');
    return ensureArray(getApiData(response, 'Buyers'), 'Buyers').map(mapBuyerFromApi);
  }

  if (moduleId === 'supplier') {
    const response = await api.get('/suppliers');
    return ensureArray(getApiData(response, 'Suppliers'), 'Suppliers').map(mapSupplierFromApi);
  }

  if (moduleId === 'contractor') {
    const response = await api.get('/contractors');
    return ensureArray(getApiData(response, 'Contractors'), 'Contractors').map(mapContractorFromApi);
  }

  
  // LABOUR MASTER
  if (moduleId === 'labour') {
    const response = await api.get('/labours');
    return ensureArray(getApiData(response, 'Labours'), 'Labours').map(mapLabourFromApi);
  }

  // MACHINE & OTHER OPERATORS
  if (moduleId === 'machine-other-operators') {
    const response = await api.get('/machine-other-operators');

    const rows = response.data?.data;

    if (!Array.isArray(rows)) {
      throw new Error(
        'Invalid Machine Operators API response.'
      );
    }

    return rows.map(mapMachineOperatorFromApi);
  }


  const data = getStorageItem(getKey(moduleId), []);
  return Array.isArray(data) ? data : [];
}

// ============================================
// GET RECORD BY KEY
// ============================================

export async function getRecordByKey(moduleId, keyField, keyValue) {
  const records = await getRecords(moduleId);
  return records.find(item => String(item[keyField]) === String(keyValue)) || null;
}

// ============================================
// ADD RECORD
// ============================================

export async function addRecord(moduleId, keyField, record) {
  if (moduleId === 'location') {
    const response = await api.post('/locations', mapLocationToApi(record));
    return mapLocationFromApi(getApiData(response, 'Locations'));
  }
  if (moduleId === 'currency') {
    const response = await api.post('/currencies', mapCurrencyToApi(record));
    return mapCurrencyFromApi(getApiData(response, 'Currencies'));
  }
  if (moduleId === 'tax') {
    const response = await api.post('/taxes', mapTaxToApi(record));
    return mapTaxFromApi(getApiData(response, 'Taxes'));
  }

  if (moduleId === 'group') {
    const response = await api.post('/groups', mapGroupToApi(record));
    return mapGroupFromApi(getApiData(response, 'Groups'));
  }

  if (moduleId === 'range') {
    const response = await api.post('/ranges', mapRangeToApi(record));
    return mapRangeFromApi(getApiData(response, 'Ranges'));
  }

  if (moduleId === 'category') {
    const response = await api.post('/categories', mapCategoryToApi(record));
    return mapCategoryFromApi(getApiData(response, 'Categories'));
  }

  if (moduleId === 'colors') {
    const response = await api.post('/colors', mapColorToApi(record));
    return mapColorFromApi(getApiData(response, 'Colors'));
  }

  if (moduleId === 'style') {
    const payload = await mapStyleToApi(record);
    const response = await api.post('/styles', payload);
    const createdRow = getApiData(response, 'Styles');

    if (!createdRow || Array.isArray(createdRow)) {
      throw new Error('Style API did not return the created record.');
    }

    const lookupMaps = await getStyleLookupMaps();
    return mapStyleFromApi(createdRow, lookupMaps.ranges, lookupMaps.categories, lookupMaps.colors);
  }

  if (moduleId === 'materials') {
    const payload = await mapMaterialToApi(record);
    const response = await api.post('/materials', payload);
    return mapMaterialFromApi(getApiData(response, 'Materials'));
  }

  if (moduleId === 'division') {
    const response = await api.post('/divisions', mapDivisionToApi(record));
    return mapDivisionFromApi(getApiData(response, 'Divisions'));
  }

  if (moduleId === 'buyer') {
    const response = await api.post('/buyers', mapBuyerToApi(record));
    return mapBuyerFromApi(getApiData(response, 'Buyers'));
  }

  if (moduleId === 'supplier') {
    const response = await api.post('/suppliers', mapSupplierToApi(record));
    return mapSupplierFromApi(getApiData(response, 'Suppliers'));
  }

  if (moduleId === 'contractor') {
    const response = await api.post('/contractors', mapContractorToApi(record));
    return mapContractorFromApi(getApiData(response, 'Contractors'));
  }

  // LABOUR MASTER
  if (moduleId === 'labour') {
    const response = await api.post('/labours', mapLabourToApi(record));
    return mapLabourFromApi(getApiData(response, 'Labours'));
  }

  // MACHINE & OTHER OPERATORS
  if (moduleId === 'machine-other-operators') {
    const payload = mapMachineOperatorToApi(record);

    const response = await api.post(
      '/machine-other-operators',
      payload
    );

    if (!response.data?.data) {
      throw new Error(
        'Machine operator was not returned by the server.'
      );
    }

    return mapMachineOperatorFromApi(response.data.data);
  }


  const records = getStorageItem(getKey(moduleId), []);
  const code = String(record[keyField] ?? '').trim();

  if (!code) throw new Error('Primary code is required.');

  const duplicate = records.some(
    item => String(item[keyField]).toLowerCase() === code.toLowerCase()
  );

  if (duplicate) throw new Error(`A record with code "${code}" already exists.`);

  const next = [...records, { ...record, [keyField]: code }];
  setStorageItem(getKey(moduleId), next);
  return next;
}

// ============================================
// UPDATE RECORD
// ============================================

export async function updateRecord(moduleId, keyField, keyValue, updatedFields) {
  if (moduleId === 'location') {
    const id = updatedFields.locationId;
    if (!id) throw new Error('Location database ID is missing.');
    const response = await api.put(`/locations/${id}`, mapLocationToApi(updatedFields));
    return mapLocationFromApi(getApiData(response, 'Locations'));
  }
  if (moduleId === 'currency') {
    const id = updatedFields.currencyId;
    if (!id) throw new Error('Currency database ID is missing.');
    const response = await api.put(`/currencies/${id}`, mapCurrencyToApi(updatedFields));
    return mapCurrencyFromApi(getApiData(response, 'Currencies'));
  }
  if (moduleId === 'tax') {
    const id = updatedFields.taxId;
    if (!id) throw new Error('Tax database ID is missing.');
    const response = await api.put(`/taxes/${id}`, mapTaxToApi(updatedFields));
    return mapTaxFromApi(getApiData(response, 'Taxes'));
  }

  if (moduleId === 'group') {
    const id = updatedFields.itemGroupId;
    if (!id) throw new Error('Group database ID is missing.');
    const response = await api.put(`/groups/${id}`, mapGroupToApi(updatedFields));
    return mapGroupFromApi(getApiData(response, 'Groups'));
  }

  if (moduleId === 'range') {
    const id = updatedFields.rangeId;
    if (!id) throw new Error('Range database ID is missing.');
    const response = await api.put(`/ranges/${id}`, mapRangeToApi(updatedFields));
    return mapRangeFromApi(getApiData(response, 'Ranges'));
  }

  if (moduleId === 'category') {
    const id = updatedFields.categoryId;
    if (!id) throw new Error('Category database ID is missing.');
    const response = await api.put(`/categories/${id}`, mapCategoryToApi(updatedFields));
    return mapCategoryFromApi(getApiData(response, 'Categories'));
  }

  if (moduleId === 'colors') {
    const id = updatedFields.colorId;
    if (!id) throw new Error('Colour database ID is missing.');
    const response = await api.put(`/colors/${id}`, mapColorToApi(updatedFields));
    return mapColorFromApi(getApiData(response, 'Colors'));
  }

  if (moduleId === 'style') {
    const styleId = updatedFields.styleId || keyValue;
    if (!styleId) throw new Error('Style database ID is missing. Reload the list and try again.');

    const payload = await mapStyleToApi(updatedFields);
    const response = await api.put(`/styles/${styleId}`, payload);
    const updatedRow = getApiData(response, 'Styles');

    if (!updatedRow || Array.isArray(updatedRow)) {
      throw new Error('Style API did not return the updated record.');
    }

    const lookupMaps = await getStyleLookupMaps();
    return mapStyleFromApi(updatedRow, lookupMaps.ranges, lookupMaps.categories, lookupMaps.colors);
  }

  if (moduleId === 'materials') {
    const materialId = updatedFields.materialId;
    if (!materialId) throw new Error('Material database ID is missing.');

    const payload = await mapMaterialToApi(updatedFields);
    const response = await api.put(`/materials/${materialId}`, payload);
    return mapMaterialFromApi(getApiData(response, 'Materials'));
  }

  if (moduleId === 'division') {
    const divisionId = updatedFields.divisionId;
    if (!divisionId) throw new Error('Division database ID is missing. Reload the list and try again.');

    const response = await api.put(`/divisions/${divisionId}`, mapDivisionToApi(updatedFields));
    return mapDivisionFromApi(getApiData(response, 'Divisions'));
  }

  if (moduleId === 'buyer') {
    const buyerId = updatedFields.buyerId;
    if (!buyerId) throw new Error('Buyer database ID is missing.');
    const response = await api.put(`/buyers/${buyerId}`, mapBuyerToApi(updatedFields));
    return mapBuyerFromApi(getApiData(response, 'Buyers'));
  }

  if (moduleId === 'supplier') {
    const supplierId = updatedFields.supplierId;
    if (!supplierId) throw new Error('Supplier database ID is missing.');
    const response = await api.put(`/suppliers/${supplierId}`, mapSupplierToApi(updatedFields));
    return mapSupplierFromApi(getApiData(response, 'Suppliers'));
  }

  if (moduleId === 'contractor') {
    const contractorId = updatedFields.contractorId;
    if (!contractorId) throw new Error('Contractor database ID is missing.');
    const response = await api.put(`/contractors/${contractorId}`, mapContractorToApi(updatedFields));
    return mapContractorFromApi(getApiData(response, 'Contractors'));
  }

  // LABOUR MASTER
  if (moduleId === 'labour') {
    const labourId = updatedFields.labourId;
    if (!labourId) throw new Error('Labour database ID is missing. Reload the list and try again.');

    const response = await api.put(`/labours/${labourId}`, mapLabourToApi(updatedFields));
    return mapLabourFromApi(getApiData(response, 'Labours'));
  }

  // MACHINE & OTHER OPERATORS
  if (moduleId === 'machine-other-operators') {
    const databaseId = updatedFields.machineOperatorId;

    if (!databaseId) {
      throw new Error(
        'Machine operator database ID is missing. Reload the list and try again.'
      );
    }

    const payload = mapMachineOperatorToApi(updatedFields);

    const response = await api.put(
      `/machine-other-operators/${databaseId}`,
      payload
    );

    if (!response.data?.data) {
      throw new Error(
        'Updated machine operator was not returned by the server.'
      );
    }

    return mapMachineOperatorFromApi(response.data.data);
  }


  const records = getStorageItem(getKey(moduleId), []);

  const next = records.map(item =>
    String(item[keyField]) === String(keyValue)
      ? { ...item, ...updatedFields, [keyField]: item[keyField] }
      : item
  );

  setStorageItem(getKey(moduleId), next);
  return next;
}

// ============================================
// DELETE RECORD
// ============================================

export async function deleteRecord(moduleId, keyField, keyValue, databaseId) {
  if (moduleId === 'location') {
    if (!databaseId) throw new Error('Location database ID is missing.');
    await api.delete(`/locations/${databaseId}`);
    return true;
  }
  if (moduleId === 'currency') {
    if (!databaseId) throw new Error('Currency database ID is missing.');
    await api.delete(`/currencies/${databaseId}`);
    return true;
  }
  if (moduleId === 'tax') {
    if (!databaseId) throw new Error('Tax database ID is missing.');
    await api.delete(`/taxes/${databaseId}`);
    return true;
  }

  if (moduleId === 'group') {
    if (!databaseId) throw new Error('Group database ID is missing.');
    await api.delete(`/groups/${databaseId}`);
    return true;
  }

  if (moduleId === 'range') {
    if (!databaseId) throw new Error('Range database ID is missing.');
    await api.delete(`/ranges/${databaseId}`);
    return true;
  }

  if (moduleId === 'category') {
    if (!databaseId) throw new Error('Category database ID is missing.');
    await api.delete(`/categories/${databaseId}`);
    return true;
  }

  if (moduleId === 'colors') {
    if (!databaseId) throw new Error('Colour database ID is missing.');
    await api.delete(`/colors/${databaseId}`);
    return true;
  }

  if (moduleId === 'style') {
    let styleId = databaseId;

    if (!styleId) {
      const existing = await getRecordByKey('style', keyField, keyValue);
      styleId = existing?.styleId;
    }

    if (!styleId) throw new Error('Style database ID is missing. Reload the list and try again.');
    await api.delete(`/styles/${styleId}`);
    return true;
  }

  if (moduleId === 'materials') {
    if (!databaseId) throw new Error('Material database ID is missing.');
    await api.delete(`/materials/${databaseId}`);
    return true;
  }

  if (moduleId === 'division') {
    if (!databaseId) throw new Error('Division database ID is missing. Reload the list and try again.');
    await api.delete(`/divisions/${databaseId}`);
    return true;
  }

  if (moduleId === 'buyer') {
    if (!databaseId) throw new Error('Buyer database ID is missing.');
    await api.delete(`/buyers/${databaseId}`);
    return true;
  }

  if (moduleId === 'supplier') {
    if (!databaseId) throw new Error('Supplier database ID is missing.');
    await api.delete(`/suppliers/${databaseId}`);
    return true;
  }

  if (moduleId === 'contractor') {
    if (!databaseId) throw new Error('Contractor database ID is missing.');
    await api.delete(`/contractors/${databaseId}`);
    return true;
  }

  // LABOUR MASTER
  if (moduleId === 'labour') {
    if (!databaseId) throw new Error('Labour database ID is missing.');
    await api.delete(`/labours/${databaseId}`);
    return true;
  }

  // MACHINE & OTHER OPERATORS
  if (moduleId === 'machine-other-operators') {
    if (!databaseId) {
      throw new Error(
        'Machine operator database ID is missing.'
      );
    }

    await api.delete(
      `/machine-other-operators/${databaseId}`
    );

    return true;
  }


  const records = getStorageItem(getKey(moduleId), []);
  const next = records.filter(item => String(item[keyField]) !== String(keyValue));

  setStorageItem(getKey(moduleId), next);
  return next;
}
