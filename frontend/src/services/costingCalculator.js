
// frontend/src/services/costingCalculator.js

// Convert values safely into numbers
export const toNumber = (value, fallback = 0) => {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
};

// Round to 2 decimal places
export const round2 = (value) => {
  return (
    Math.round((toNumber(value) + Number.EPSILON) * 100) / 100
  );
};

// Round to 4 decimal places
export const round4 = (value) => {
  return (
    Math.round((toNumber(value) + Number.EPSILON) * 10000) / 10000
  );
};

// Calculate percentage amount
export const percentOf = (amount, percentage) => {
  return round2(
    (toNumber(amount) * toNumber(percentage)) / 100
  );
};

// Format currency
export function formatCurrency(value, symbol = '₹') {
  const amount = toNumber(value);

  return `${symbol}${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Calculate labour breakdown total
const calculateLabourTotal = (labourBreakdown = {}) => {
  let total = 0;

  Object.entries(labourBreakdown).forEach(([key, value]) => {
    // Handle nested other operation rates
    if (
      key === 'otherOperationRates' &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      Object.values(value).forEach((rate) => {
        total += toNumber(rate);
      });
      return;
    }

    // Only calculate numeric labour values
    if (
      value === null ||
      value === undefined ||
      typeof value !== 'object'
    ) {
      total += toNumber(value);
    }
  });

  return round2(total);
};

// Main costing calculator
export function calculateCostingSheet(sheet = {}) {
  const materials = Array.isArray(sheet.materials)
    ? sheet.materials
    : [];

  // ----------------------------------
  // 1. MATERIAL COST
  // ----------------------------------

  const calculatedMaterials = materials.map((item) => {
    const qty = toNumber(item.qty ?? item.quantity);
    const rate = toNumber(item.rate);

    return {
      ...item,
      qty,
      rate,
      amount: round2(qty * rate),
    };
  });

  const primeCost = round2(
    calculatedMaterials.reduce(
      (total, item) => total + item.amount,
      0
    )
  );

  // ----------------------------------
  // 2. LABOUR COST
  // ----------------------------------

  const labourBreakdown = sheet.labourBreakdown || {};

  const breakdownTotal = calculateLabourTotal(labourBreakdown);

  const enteredLabour = toNumber(sheet.labourCharges);

  const labourCharges = round2(
    enteredLabour !== 0 ? enteredLabour : breakdownTotal
  );

  // ----------------------------------
  // 3. PACKING COST
  // ----------------------------------

  const packingPercent = toNumber(sheet.packingPercent);
  const enteredPacking = toNumber(sheet.packingValue);

  const packingValue = round2(
    enteredPacking !== 0
      ? enteredPacking
      : percentOf(
          primeCost + labourCharges,
          packingPercent
        )
  );

  // ----------------------------------
  // 4. ESCALATION
  // ----------------------------------

  const escalationPercent = toNumber(sheet.escalationPercent);

  const escalationValue = percentOf(
    primeCost + labourCharges + packingValue,
    escalationPercent
  );

  // ----------------------------------
  // 5. OVERHEAD
  // ----------------------------------

  const overheadPercent = toNumber(sheet.overheadPercent);

  const overheadBase =
    primeCost +
    labourCharges +
    packingValue +
    escalationValue;

  const overheadValue = percentOf(
    overheadBase,
    overheadPercent
  );

  // ----------------------------------
  // 6. BASIC COST
  // ----------------------------------

  const basicCost = round2(
    primeCost +
      labourCharges +
      packingValue +
      escalationValue +
      overheadValue
  );

  // ----------------------------------
  // 7. PROFIT
  // ----------------------------------

  const profitPercent = toNumber(sheet.profitPercent);

  const profitValue = percentOf(
    basicCost,
    profitPercent
  );

  const exFactoryPrice = round2(
    basicCost + profitValue
  );

  // ----------------------------------
  // 8. COMMISSION
  // ----------------------------------

  const commissionPercent = toNumber(sheet.commissionPercent);

  const commissionValue = percentOf(
    exFactoryPrice,
    commissionPercent
  );

  // ----------------------------------
  // 9. TRANSPORT / HANDLING
  // ----------------------------------

  const transportPercent = toNumber(sheet.transportPercent);

  const transportValue = percentOf(
    exFactoryPrice + commissionValue,
    transportPercent
  );

  const fobPrice = round2(
    exFactoryPrice +
      commissionValue +
      transportValue
  );

  // ----------------------------------
  // 10. FREIGHT
  // ----------------------------------

  const weightKg = toNumber(sheet.weightKg);
  const freightRatePerKg = toNumber(sheet.freightRatePerKg);

  const freightAmount = round2(
    weightKg * freightRatePerKg
  );

  const cfPrice = round2(
    fobPrice + freightAmount
  );

  // ----------------------------------
  // 11. INSURANCE
  // ----------------------------------

  const insurancePercent = toNumber(sheet.insurancePercent);

  const insuranceValue = percentOf(
    cfPrice,
    insurancePercent
  );

  const cifPrice = round2(
    cfPrice + insuranceValue
  );

  // ----------------------------------
  // 12. CURRENCY CONVERSION
  // ----------------------------------

  const currency = String(sheet.currency || 'INR')
    .trim()
    .toUpperCase();

  const conversionRate = toNumber(sheet.conversionRate);

  const isConversionRateValid =
    currency === 'INR' || conversionRate > 0;

  const convert = (value) => {
    if (currency === 'INR' || !isConversionRateValid) {
      return round2(value);
    }

    return round2(value / conversionRate);
  };

  const foreignCurrencyValue = convert(cifPrice);

  // ----------------------------------
  // 13. RESULT
  // ----------------------------------

  const breakdown = [
    { step: 'Prime Cost', baseLabel: 'Materials', percentage: null, formula: 'Σ (Qty × Rate)', unrounded: primeCost, rounded: primeCost },
    { step: 'Labour', baseLabel: 'Operation charges', percentage: null, formula: 'Sum of labour operations', unrounded: labourCharges, rounded: labourCharges },
    { step: 'Packing', baseLabel: 'Prime Cost + Labour', percentage: packingPercent, formula: 'Base × Packing % (or entered amount)', unrounded: packingValue, rounded: packingValue },
    { step: 'Escalation', baseLabel: 'Prime Cost + Labour + Packing', percentage: escalationPercent, formula: 'Base × Escalation %', unrounded: escalationValue, rounded: escalationValue },
    { step: 'Overhead', baseLabel: 'Cost before overhead', percentage: overheadPercent, formula: 'Base × Overhead %', unrounded: overheadValue, rounded: overheadValue },
    { step: 'Basic Cost', baseLabel: 'Prime + Labour + Packing + Escalation + Overhead', percentage: null, formula: 'Sum of direct cost and overhead', unrounded: basicCost, rounded: basicCost },
    { step: 'Profit', baseLabel: 'Basic Cost', percentage: profitPercent, formula: 'Basic Cost × Profit %', unrounded: profitValue, rounded: profitValue },
    { step: 'Ex-Factory', baseLabel: 'Basic Cost + Profit', percentage: null, formula: 'Basic Cost + Profit', unrounded: exFactoryPrice, rounded: exFactoryPrice },
    { step: 'Commission', baseLabel: 'Ex-Factory Price', percentage: commissionPercent, formula: 'Ex-Factory × Commission %', unrounded: commissionValue, rounded: commissionValue },
    { step: 'Transport / Handling', baseLabel: 'Ex-Factory + Commission', percentage: transportPercent, formula: 'Base × Transport %', unrounded: transportValue, rounded: transportValue },
    { step: 'FOB', baseLabel: 'Ex-Factory + Commission + Transport', percentage: null, formula: 'Sum of export charges', unrounded: fobPrice, rounded: fobPrice },
    { step: 'Freight', baseLabel: 'Weight × Freight Rate', percentage: null, formula: 'Weight (KG) × Freight Rate / KG', unrounded: freightAmount, rounded: freightAmount },
    { step: 'C&F', baseLabel: 'FOB + Freight', percentage: null, formula: 'FOB + Freight', unrounded: cfPrice, rounded: cfPrice },
    { step: 'Insurance', baseLabel: 'C&F Price', percentage: insurancePercent, formula: 'C&F × Insurance %', unrounded: insuranceValue, rounded: insuranceValue },
    { step: 'CIF', baseLabel: 'C&F + Insurance', percentage: null, formula: 'C&F + Insurance', unrounded: cifPrice, rounded: cifPrice },
  ];

  return {
    materials: calculatedMaterials,

    primeCost,
    labourCharges,
    packingValue,
    escalationValue,
    overheadValue,
    basicCost,

    profitValue,
    exFactoryPrice,
    commissionValue,
    transportValue,
    fobPrice,

    freightAmount,
    cfPrice,

    insuranceValue,
    cifPrice,

    currency,
    conversionRate,
    isConversionRateValid,
    foreignCurrencyValue,

    converted: {
      primeCost: convert(primeCost),
      basicCost: convert(basicCost),
      exFactoryPrice: convert(exFactoryPrice),
      fobPrice: convert(fobPrice),
      cfPrice: convert(cfPrice),
    },

    breakdown,
  };
}
