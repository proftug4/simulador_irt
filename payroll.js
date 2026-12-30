// Motor mensal do regime IRT de 2026. Montantes internos em cêntimos, taxas em pontos base.
const payroll2026 = (() => {
  'use strict';

  const { MAX_AMOUNT, CENTS, RATE_SCALE, toCents, lowerBound, quantize, fraction, freeze } = mathCore;
  const SUBCENT_SCALE = 100;
  const TAX_SCALE = BigInt(RATE_SCALE * SUBCENT_SCALE);
  const RULES = {
    year: 2026, version: 'IRT-2026-14/25-v0.3', start: '2026-01-01', end: '2026-12-31',
    workerRound: [1, 'half_up'], employerRound: [1, 'half_up'], serviceRound: [1, 'half_up'],
    taxRound: [100, 'ceil'], notice: 'simulação condicionada a R1 — interpretação operacional por confirmar',
    contributory: ['base', 'meal', 'transport', 'other', 'christmas'],
    ordinaryBonuses: ['vacation', 'christmas'],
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

  const profiles = freeze({
    IRT2026_R1: RULES,
    IRT2026_PRIMAVERA_OBS: { ...RULES, taxRound: [100, 'half_up'], notice: 'Observação empírica de 2026.' }
  });

  function amounts(input, fields) {
    return Object.fromEntries(fields.map(key => [key, toCents(Object.hasOwn(input, key) ? input[key] : 0)]));
  }

  function workerRateFor(status = 'normal', rules = RULES) {
    if (typeof status !== 'string' || !Object.hasOwn(rules.workerRates, status)) {
      throw new RangeError('Situação contributiva inválida.');
    }
    return rules.workerRates[status];
  }

  function calculateCents(values, workerRate, rules = RULES) {
    const { base, meal, transport, other, vacation, family, deductions } = values;
    const inssBase = rules.contributory.reduce((sum, key) => sum + (values[key] ?? 0), 0);
    const bonuses = rules.ordinaryBonuses.reduce((sum, key) => sum + (values[key] ?? 0), 0);
    const gross = base + meal + transport + other + vacation + (values.christmas ?? 0) + family;
    const workerInss = quantize(inssBase * workerRate, RATE_SCALE, rules.workerRound);
    const employerInss = quantize(inssBase * rules.employerRate, RATE_SCALE, rules.employerRound);
    const taxableMeal = Math.max(0, meal - rules.mealExemption * CENTS);
    const taxableTransport = Math.max(0, transport - rules.transportExemption * CENTS);
    // Preservar a fracção de cêntimo do limite de 5% até à liquidação do IRT.
    const taxableFamilyUnits = Math.max(0, family * SUBCENT_SCALE - base * rules.familyRate / (RATE_SCALE / SUBCENT_SCALE));
    const taxBeforeUnits = (base + other + bonuses + taxableMeal + taxableTransport) * SUBCENT_SCALE + taxableFamilyUnits;
    const taxableUnits = Math.max(0, taxBeforeUnits - workerInss * SUBCENT_SCALE);
    const bracket = rules.brackets.find(entry => taxableUnits <= entry.max * CENTS * SUBCENT_SCALE);
    const rawTax = BigInt(bracket.fixed * CENTS) * TAX_SCALE
      + BigInt(taxableUnits - bracket.excess * CENTS * SUBCENT_SCALE) * BigInt(bracket.rate);
    const irt = quantize(rawTax, TAX_SCALE, rules.taxRound);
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

  // Montantes em cêntimos. O abono pressupõe qualificação prévia.
  function monthly(input) {
    const { b, a, t, o, f, n, d, family } = mathCore.fields(input,
      ['b', 'a', 't', 'o', 'f', 'n', 'd', 'family'], ['status', 'profile', 'fact_date']);
    const { profile = 'IRT2026_R1', status = 'normal' } = input;
    if (typeof profile !== 'string' || !Object.hasOwn(profiles, profile)) throw new RangeError('Perfil IRT inválido.');
    const r = profiles[profile];
    const { fact_date = r.start } = input;
    mathCore.dateInRange(fact_date, r.start, r.end);
    const row = calculateCents({ base: b, meal: a, transport: t, other: o, vacation: f, christmas: n,
      deductions: d, family }, workerRateFor(status, r), r);
    return { g: row.gross, bi: row.inssBase, ss: row.workerInss, emp: row.employerInss,
      taxable: fraction(row.taxableUnits, SUBCENT_SCALE), raw_tax: fraction(row.rawTax, TAX_SCALE),
      irt: row.irt, net: row.net, cost: row.employerCost, profile, policy_version: r.version,
      fact_date, notice: r.notice, negative_net: row.net < 0, net_before_deductions: row.net + d };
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
        candidate - quantize(candidate * RULES.serviceRate, RATE_SCALE, RULES.serviceRound) >= value);
      if (gross > MAX_AMOUNT * CENTS) throw new RangeError('O valor bruto necessário excede 1 000 000 000 Kz.');
    } else {
      throw new RangeError('Tipo de cálculo inválido.');
    }
    const irt = quantize(gross * RULES.serviceRate, RATE_SCALE, RULES.serviceRound);
    return { gross: gross / CENTS, irt: irt / CENTS, net: (gross - irt) / CENTS, direction };
  }

  return Object.freeze({ RULES, profiles, monthly, MAX_AMOUNT, toCents, calculate, solveInverse, calculateService });
})();
