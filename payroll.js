// Motor mensal do regime IRT de 2026. Montantes internos em cêntimos, taxas em pontos base.
const payroll2026 = (() => {
  'use strict';

  const CENTS = 100;
  const RATE_SCALE = 10000;
  const SUBCENT_SCALE = 100;
  const TAX_SCALE = BigInt(RATE_SCALE * SUBCENT_SCALE);
  const TAX_UNIT = TAX_SCALE * BigInt(CENTS);
  const MAX_AMOUNT = 1000000000;
  const RULES = {
    year: 2026,
    regime: 'IRT',
    mealExemption: 30000,
    transportExemption: 30000,
    familyRate: 500,
    employerRate: 800,
    serviceRate: 650,
    workerRates: { normal: 300, retired: 800 },
    // Limite inferior exclusivo, superior inclusivo. O limite inferior é também a referência.
    brackets: [
      [0, 150000, 0, 0],
      [150000, 200000, 12500, 1600],
      [200000, 300000, 31250, 1800],
      [300000, 500000, 49250, 1900],
      [500000, 1000000, 87250, 2000],
      [1000000, 1500000, 187250, 2100],
      [1500000, 2000000, 292250, 2200],
      [2000000, 2500000, 402250, 2300],
      [2500000, 5000000, 517250, 2400],
      [5000000, 10000000, 1117250, 2450],
      [10000000, Infinity, 2342250, 2500]
    ].map(([min, max, fixed, rate]) => ({ min, max, fixed, rate, excess: min }))
  };

  function toCents(value, label = 'O montante') {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_AMOUNT) {
      throw new RangeError(label + ' deve estar entre 0 e 1 000 000 000 Kz.');
    }
    const cents = Math.round(value * CENTS);
    if (cents / CENTS !== value) throw new RangeError(label + ' admite até duas casas decimais.');
    return cents;
  }

  function amounts(input, fields) {
    return Object.fromEntries(fields.map(key => [key, toCents(Object.hasOwn(input, key) ? input[key] : 0)]));
  }

  function workerRateFor(status = 'normal') {
    if (typeof status !== 'string' || !Object.hasOwn(RULES.workerRates, status)) {
      throw new RangeError('Situação contributiva inválida.');
    }
    return RULES.workerRates[status];
  }

  function roundRateToCent(base, rate) {
    return Math.floor((base * rate + RATE_SCALE / 2) / RATE_SCALE);
  }

  function roundTax(rawTax) {
    return CENTS * Number((rawTax + TAX_UNIT - 1n) / TAX_UNIT);
  }

  function calculateCents(values, workerRate) {
    const { base, meal, transport, other, vacation, family, deductions } = values;
    const inssBase = base + meal + transport + other;
    const gross = inssBase + vacation + family;
    const workerInss = roundRateToCent(inssBase, workerRate);
    const employerInss = roundRateToCent(inssBase, RULES.employerRate);
    const taxableMeal = Math.max(0, meal - RULES.mealExemption * CENTS);
    const taxableTransport = Math.max(0, transport - RULES.transportExemption * CENTS);
    // Preservar a fracção de cêntimo do limite de 5% até à liquidação do IRT.
    const taxableFamilyUnits = Math.max(0, family * SUBCENT_SCALE - base * RULES.familyRate / (RATE_SCALE / SUBCENT_SCALE));
    const taxBeforeUnits = (base + other + vacation + taxableMeal + taxableTransport) * SUBCENT_SCALE + taxableFamilyUnits;
    const taxableUnits = Math.max(0, taxBeforeUnits - workerInss * SUBCENT_SCALE);
    const bracket = RULES.brackets.find(entry => taxableUnits <= entry.max * CENTS * SUBCENT_SCALE);
    const rawTax = BigInt(bracket.fixed * CENTS) * TAX_SCALE
      + BigInt(taxableUnits - bracket.excess * CENTS * SUBCENT_SCALE) * BigInt(bracket.rate);
    const irt = roundTax(rawTax);
    return {
      ...values, gross, inssBase, workerInss, employerInss, taxableMeal, taxableTransport,
      taxableFamilyUnits, taxBeforeUnits, taxableUnits, irt, net: gross - workerInss - irt - deductions,
      employerCost: gross + employerInss, bracket, rawTax, workerRate
    };
  }

  function displayPayroll({ bracket, rawTax, workerRate, taxableFamilyUnits, taxBeforeUnits, taxableUnits, ...money }) {
    return {
      ...Object.fromEntries(Object.entries(money).map(([key, value]) => [key, value / CENTS])),
      taxableFamily: taxableFamilyUnits / (SUBCENT_SCALE * CENTS),
      taxBeforeInss: taxBeforeUnits / (SUBCENT_SCALE * CENTS),
      taxable: taxableUnits / (SUBCENT_SCALE * CENTS),
      bracket, workerRate: workerRate / RATE_SCALE
    };
  }

  function calculate(input) {
    const values = amounts(input, ['base', 'meal', 'transport', 'other', 'vacation', 'family', 'deductions']);
    return displayPayroll(calculateCents(values, workerRateFor(input.status)));
  }

  function lowerBound(low, end, predicate) {
    while (low < end) {
      const middle = low + Math.floor((end - low) / 2);
      if (predicate(middle)) end = middle;
      else low = middle + 1;
    }
    return low;
  }

  function solveInverse(input) {
    const target = toCents(input.targetNet, 'O líquido pretendido');
    const workerRate = workerRateFor(input.status);
    const template = { ...amounts(input, ['meal', 'transport', 'other', 'deductions']), vacation: 0, family: 0 };
    const at = base => calculateCents({ ...template, base: base * CENTS }, workerRate);
    const origin = at(0);
    // Com salário base em Kz inteiros, cada Kz acrescenta exactamente 100 − taxa/100 cêntimos
    // à matéria anterior ao piso de zero, mesmo depois do arredondamento do INSS.
    const slope = CENTS - workerRate / CENTS;
    const offset = origin.taxBeforeUnits / SUBCENT_SCALE - origin.workerInss;
    let start = 0;
    for (const bracket of RULES.brackets) {
      const end = Math.min(MAX_AMOUNT + 1, Math.floor((bracket.max * CENTS - offset) / slope) + 1);
      if (start >= end) continue;
      // O líquido antes do arredondamento do IRT sobe neste escalão. O líquido final pode
      // descer quando o IRT sobe 1 Kz. Procurar primeiro no limite superior sem arredondamento.
      const first = lowerBound(start, end, base => {
        const row = at(base);
        return BigInt(row.gross - row.workerInss - row.deductions - target) * TAX_SCALE >= row.rawTax;
      });
      // O arredondamento custa menos de 1 Kz e cada passo recupera pelo menos 0,69 Kz.
      for (let base = first; base < end && base <= first + 2; base += 1) {
        const row = at(base);
        if (row.net >= target) return displayPayroll(row);
      }
      start = end;
    }
    throw new RangeError('Nenhuma proposta até 1 000 000 000 Kz de salário base atinge o líquido pretendido.');
  }

  function calculateService(direction, amount) {
    const value = toCents(amount);
    let gross;
    if (direction === 'gross') {
      gross = value;
    } else if (direction === 'net') {
      // Por cada cêntimo adicional de bruto, a retenção sobe zero ou um cêntimo.
      // O líquido é não decrescente. Procurar o menor bruto que atinge o alvo.
      gross = lowerBound(0, MAX_AMOUNT * CENTS + 1, candidate =>
        candidate - roundRateToCent(candidate, RULES.serviceRate) >= value);
      if (gross > MAX_AMOUNT * CENTS) throw new RangeError('O valor bruto necessário excede 1 000 000 000 Kz.');
    } else {
      throw new RangeError('Tipo de cálculo inválido.');
    }
    const irt = roundRateToCent(gross, RULES.serviceRate);
    return { gross: gross / CENTS, irt: irt / CENTS, net: (gross - irt) / CENTS, direction };
  }

  RULES.brackets.forEach(Object.freeze);
  Object.freeze(RULES.brackets);
  Object.freeze(RULES.workerRates);
  return Object.freeze({ RULES: Object.freeze(RULES), MAX_AMOUNT, toCents, calculate, solveInverse, calculateService });
})();
