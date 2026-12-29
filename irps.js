// Lei n.º 12/26, Anexo II. Valores de entrada e resultados de caixa em cêntimos.
const payroll2027 = (() => {
  'use strict';
  const { MAX_AMOUNT, toCents } = payroll2026;
  const SCALE = 10000;
  const MAX_CENTS = MAX_AMOUNT * 100;
  const CONTRIBUTION = { normal: 300, retired: 800 };
  const AUTONOMOUS = 1000;
  const ALLOWANCE = 4300000;
  const SERVICE_RATE = 0.065;
  const EXEMPTIONS = ['ordinary', 'disability', 'diplomatic', 'ngo'];
  const SERVICE_PROFILES = ['undetermined', 'accounting', 'no-accounting', 'nonresident'];
  const FIELDS = ['meal', 'transport', 'other', 'vacation', 'christmas', 'family', 'familyLimit', 'socialBenefits', 'deductions'];
  const brackets = [
    [0, 150000, 0, 0],
    [150000, 500000, 0, 1600],
    [500000, 1500000, 56000, 1900],
    [1500000, 2500000, 246000, 2200],
    [2500000, 20000000, 466000, 2500],
    [20000000, null, 4841000, 3000]
  ].map(([min, max, fixed, rate]) => Object.freeze({ min, max, fixed, rate }));

  function parse(input) {
    if (!input || typeof input !== 'object') throw new TypeError('Indica os dados da remuneração.');
    const { status = 'normal', exemption = 'ordinary' } = input;
    if (!Object.hasOwn(CONTRIBUTION, status) || typeof status !== 'string') {
      throw new RangeError('Situação contributiva inválida.');
    }
    if (!EXEMPTIONS.includes(exemption)) throw new RangeError('Isenção inválida.');
    const amounts = Object.fromEntries(FIELDS.map(key => [key, toCents(Object.hasOwn(input, key) ? input[key] : 0)]));
    return { ...amounts, status, exemption };
  }

  function calculateCents(base, values) {
    const { meal, transport, other, vacation, christmas, family, familyLimit, socialBenefits, deductions, status, exemption } = values;
    const gross = base + meal + transport + other + vacation + christmas + family + socialBenefits;
    const inssBase = gross - vacation - family - socialBenefits;
    const workerRate = CONTRIBUTION[status];
    const workerInss = Math.floor((inssBase * workerRate + SCALE / 2) / SCALE);
    const employerInss = Math.floor((inssBase * 800 + SCALE / 2) / SCALE);
    const nonSubjectMeal = Math.min(meal, ALLOWANCE);
    const nonSubjectTransport = Math.min(transport, ALLOWANCE);
    const nonSubjectFamily = Math.min(family, familyLimit);
    const nonSubject = nonSubjectMeal + nonSubjectTransport + nonSubjectFamily + socialBenefits;
    const collectible = Math.max(0, gross - nonSubject - workerInss);
    const exempt = exemption === 'ordinary' ? 0 : collectible;
    // O art. 39.º, n.º 2, condiciona a taxa a cada subsídio que não exceda 100% do salário-base.
    const autonomousBase = exemption === 'ordinary'
      ? (vacation <= base ? vacation : 0) + (christmas <= base ? christmas : 0)
      : 0;
    const taxable = Math.max(0, collectible - exempt - autonomousBase);
    const bracket = brackets.find(row => row.max === null || taxable <= row.max * 100);
    const normalRaw = bracket.fixed * 100 * SCALE + (taxable - bracket.min * 100) * bracket.rate;
    const autonomousRaw = autonomousBase * AUTONOMOUS;
    const rawTax = normalRaw + autonomousRaw;
    // O imposto mensal é um único montante. Preservar as fracções até ao total.
    const irps = Math.ceil(rawTax / (SCALE * 100)) * 100;
    return {
      gross, inssBase, workerRate, workerInss, employerInss, nonSubjectMeal, nonSubjectTransport,
      nonSubjectFamily, nonSubject, exempt, taxable, autonomousBase, normalRaw, autonomousRaw,
      rawTax, irps, net: gross - workerInss - irps - deductions, employerCost: gross + employerInss,
      netBeforeTax: gross - workerInss - deductions, bracket
    };
  }

  function display(base, values, row) {
    const { workerRate, bracket, normalRaw, autonomousRaw, rawTax, netBeforeTax, ...amounts } = row;
    const money = Object.fromEntries(Object.entries(amounts).map(([key, cents]) => [key, cents / 100]));
    const exemptByTable = Math.min(row.taxable, brackets[0].max * 100) / 100;
    const result = {
      year: 2027, regime: 'IRPS', currency: 'AOA', base: base / 100, deductions: values.deductions / 100,
      ...money, workerRate: workerRate / SCALE, bracket, exemptByTable,
      irpsNormal: normalRaw / (SCALE * 100), irpsAutonomous: autonomousRaw / (SCALE * 100),
      irpsBeforeRounding: rawTax / (SCALE * 100),
      rounding: (row.irps * SCALE - rawTax) / (SCALE * 100),
      netBeforeFiscalRounding: (netBeforeTax * SCALE - rawTax) / (SCALE * 100)
    };
    // O motor histórico não simula isenções pessoais nem prestações sociais genéricas.
    // Comparar apenas quando a mesma composição é representável nesse motor.
    if (values.exemption !== 'ordinary' || values.socialBenefits !== 0) return { ...result, comparison: null };
    // Validar os limites da API de 2026 por prestação, antes de agregar Natal em outros.
    const input2026 = {
      base: result.base, meal: values.meal / 100, transport: values.transport / 100,
      other: (values.other + values.christmas) / 100, vacation: values.vacation / 100,
      family: values.family / 100, deductions: result.deductions, status: values.status
    };
    if (input2026.other > MAX_AMOUNT) return { ...result, comparison: null };
    const prior = payroll2026.calculate(input2026);
    return {
      ...result,
      comparison: {
        year: 2026, regime: 'IRT', tax: prior.irt, net: prior.net, employerCost: prior.employerCost,
        taxDifference: (row.irps - Math.round(prior.irt * 100)) / 100,
        netDifference: (row.net - Math.round(prior.net * 100)) / 100,
        employerCostDifference: (row.employerCost - Math.round(prior.employerCost * 100)) / 100
      }
    };
  }

  function calculate(input) {
    const values = parse(input);
    const base = toCents(input.base, 'O vencimento base');
    return display(base, values, calculateCents(base, values));
  }

  function solveInverse(input) {
    const values = parse(input);
    const target = toCents(input.targetNet, 'O líquido pretendido');
    // A passagem de cada subsídio à taxa autónoma pode alterar o líquido abruptamente.
    const cuts = [...new Set([0, values.vacation, values.christmas, MAX_CENTS + 1])].sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i += 1) {
      let low = cuts[i - 1];
      let high = cuts[i];
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        const row = calculateCents(mid, values);
        // Neste intervalo, o líquido antes do arredondamento fiscal é não decrescente.
        if ((row.netBeforeTax - target) * SCALE >= row.rawTax) high = mid;
        else low = mid + 1;
      }
      for (let base = low; base < cuts[i]; base += 1) {
        const row = calculateCents(base, values);
        if (row.net >= target) return display(base, values, row);
        // A diferença de arredondamento é inferior a 1 Kz. Mesmo à taxa máxima,
        // um avanço de 2 Kz no bruto absorve essa diferença dentro do intervalo.
        if (base - low >= 200) break;
      }
    }
    throw new RangeError('Nenhum vencimento base no intervalo suportado atinge o líquido pretendido.');
  }

  function service(direction, amount, profile = 'undetermined') {
    if (!SERVICE_PROFILES.includes(profile)) throw new RangeError('Enquadramento do prestador inválido.');
    // Art. 38.º, n.º 6, e art. 45.º, n.º 1, al. b). Convenção ao cêntimo por pagamento.
    const { gross, irt, net } = payroll2026.calculateService(direction, amount);
    const nature = {
      undetermined: 'A natureza depende do enquadramento do prestador.',
      accounting: 'Retenção provisória, dedutível à colecta definitiva.',
      'no-accounting': 'Retenção liberatória para este pagamento, nos termos do art. 38.º, n.º 7.',
      nonresident: 'Retenção liberatória definitiva, nos termos do art. 38.º, n.º 8.'
    }[profile];
    return { year: 2027, regime: 'IRPS', category: 'B', currency: 'AOA', gross, withholding: irt, rate: SERVICE_RATE, net, profile, nature };
  }

  return Object.freeze({
    calculate, solveInverse, service, brackets: Object.freeze(brackets),
    fields: Object.freeze(FIELDS), exemptions: Object.freeze(EXEMPTIONS), serviceProfiles: Object.freeze(SERVICE_PROFILES)
  });
})();
