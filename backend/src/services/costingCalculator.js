const number = (value) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};
const round = (value) => Math.round((number(value) + Number.EPSILON) * 100) / 100;
const percentOf = (base, percentage) => round(number(base) * number(percentage) / 100);

// Keep server-side totals aligned with the costing sheet's live preview.
export function calculateCosting({ materials = [], labour = {}, charges = {}, commissionPercent = 0, conversionRate = 1 }) {
  const materialTotal = round(materials.reduce((sum, item) => sum + number(item.quantity) * number(item.rate), 0));
  const labourTotal = round(
    number(labour.cuttingCharges) + number(labour.skivingCharges) +
    number(labour.splittingCharges) + number(labour.fabricationCharges) +
    number(labour.embossingCharges) + number(labour.otherCharges) +
    number(labour.extraCharges) + number(labour.miscCharges)
  );
  const packingValue = number(charges.packingValue) || percentOf(materialTotal + labourTotal, charges.packingPercent);
  const escalationValue = number(charges.escalationValue) || percentOf(materialTotal + labourTotal + packingValue, charges.escalationPercent);
  const overheadBase = materialTotal + labourTotal + packingValue + escalationValue;
  const overheadValue = number(charges.overheadValue) || percentOf(overheadBase, charges.overheadPercent);
  const basicCost = round(materialTotal + labourTotal + packingValue + escalationValue + overheadValue);
  const profitValue = number(charges.profitValue) || percentOf(basicCost, charges.profitPercent);
  const exFactoryPrice = round(basicCost + profitValue);
  const commissionValue = percentOf(exFactoryPrice, commissionPercent);
  const transportBase = exFactoryPrice + commissionValue;
  const transportHandlingValue = number(charges.transportHandlingValue) || percentOf(transportBase, charges.transportHandlingPercent);
  const fobPrice = round(transportBase + transportHandlingValue);
  const freightAmount = number(charges.freightAmount);
  const cnfPrice = round(fobPrice + freightAmount);
  const insuranceValue = number(charges.insuranceValue) || percentOf(cnfPrice, charges.insurancePercent);
  const cifPrice = round(cnfPrice + insuranceValue);
  const rate = number(conversionRate) || 1;
  const valueInEuro = round(cifPrice / rate);

  return {
    primeCost: materialTotal, labourTotal, packingValue: round(packingValue),
    escalationValue: round(escalationValue), overheadValue: round(overheadValue),
    bankMiscValue: 0, transportHandlingValue: round(transportHandlingValue),
    profitValue: round(profitValue), basicCost, exFactoryPrice,
    commissionValue, fobPrice, cnfPrice, insuranceValue: round(insuranceValue),
    cifPrice, valueInEuro,
  };
}
