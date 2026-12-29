// Lei n.º 12/26, Anexo II. Valores de entrada e resultados de caixa em cêntimos.
const irps2027 = (() => {
  'use strict';
  const { MAX_AMOUNT, toCents, RATE_SCALE: SCALE, quantize, fraction, lowerBound, freeze } = mathCore;
  const MAX_CENTS = MAX_AMOUNT * 100;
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

  // Escalões em Kz, restantes montantes em cêntimos e taxas em pontos base.
  const R1 = {
    version: 'IRPS-2027-12/26-v0.3', start: '2027-01-01', end: '2027-12-31', brackets,
    mealMonth: 4300000, transportMonth: 4300000, mealYear: 51600000, transportYear: 51600000,
    // Férias e abono ficam fora. Nas prestações sociais só entra o saldo não excluído.
    contributory: ['base', 'meal', 'transport', 'other', 'christmas', 'socialBalance'],
    workerRates: { normal: 300, retired: 800 }, employerRate: 800, autonomousRate: 1000,
    serviceRate: 650, serviceRound: [1, 'half_up'],
    // Limiar fiscal autónomo e âmbito da simulação regular evoluem separadamente.
    bonusThreshold: 10000, regularBonusMax: 10000, legalBonusMin: 5000, defaultBonus: 5000,
    generalMinimumPay: 10000000,
    workerRound: [1, 'half_up'], employerRound: [1, 'half_up'], bonusRound: [1, 'half_up'],
    totalRound: [100, 'ceil'], ordinaryRound: [100, 'ceil'], autonomousRound: [100, 'ceil'],
    operation: 'combined', christmasAllocation: 'ordinary', excessPolicy: 'all_ordinary',
    notice: 'simulação condicionada a R1 — interpretação operacional por confirmar'
  };
  const alternative = 'Cenário alternativo por confirmar, apenas para comparação.';
  const profiles = freeze({
    R1,
    R2_EMPIRICAL: { ...R1, totalRound: [100, 'half_up'], notice: 'Prática observada em 2026, sem confirmação para 2027.' },
    ALT_NATAL_SS: { ...R1, christmasAllocation: 'autonomous', notice: alternative },
    ALT_EXCESS_ONLY: { ...R1, excessPolicy: 'excess_ordinary', notice: alternative },
    ALT_SEPARATE_ROUND: { ...R1, operation: 'separate', notice: alternative }
  });

  function parse(input) {
    if (!input || typeof input !== 'object') throw new TypeError('Indica os dados da remuneração.');
    const { status = 'normal', exemption = 'ordinary' } = input;
    if (!Object.hasOwn(R1.workerRates, status) || typeof status !== 'string') {
      throw new RangeError('Situação contributiva inválida.');
    }
    if (!EXEMPTIONS.includes(exemption)) throw new RangeError('Isenção inválida.');
    const amounts = Object.fromEntries(FIELDS.map(key => [key, toCents(Object.hasOwn(input, key) ? input[key] : 0)]));
    return { ...amounts, status, exemption };
  }

  function calculateCents(base, values, r = R1) {
    const { meal, transport, other, vacation, christmas, family, familyLimit, socialBenefits,
      deductions, status, exemption, priorA = 0, priorT = 0, fiscal = socialBenefits,
      excludedContribution = socialBenefits } = values;
    const gross = base + meal + transport + other + vacation + christmas + family + socialBenefits;
    const components = { base, meal, transport, other, vacation, christmas, family,
      socialBalance: socialBenefits - excludedContribution };
    const inssBase = r.contributory.reduce((sum, key) => sum + components[key], 0);
    const workerRate = r.workerRates[status];
    const contribution = value => quantize(value * workerRate, SCALE, r.workerRound);
    const workerInss = contribution(inssBase);
    const employerInss = quantize(inssBase * r.employerRate, SCALE, r.employerRound);
    const nonSubjectMeal = Math.min(meal, r.mealMonth, r.mealYear - priorA);
    const nonSubjectTransport = Math.min(transport, r.transportMonth, r.transportYear - priorT);
    const nonSubjectFamily = Math.min(family, familyLimit);
    const nonSubject = nonSubjectMeal + nonSubjectTransport + nonSubjectFamily + fiscal;
    const collectible = Math.max(0, gross - nonSubject - workerInss);
    const exempt = exemption === 'ordinary' ? 0 : collectible;
    const threshold = Math.floor(base * r.bonusThreshold / SCALE);
    function eligible(amount) {
      if (exemption !== 'ordinary') return 0;
      if (amount <= threshold) return amount;
      return r.excessPolicy === 'excess_ordinary' ? threshold : 0;
    }
    const eligibleN = eligible(christmas);
    const allocated = r.christmasAllocation === 'autonomous'
      ? workerInss - contribution(inssBase - eligibleN) : 0;
    const autonomousBase = eligible(vacation) + eligibleN - allocated;
    const taxable = Math.max(0, collectible - exempt - autonomousBase);
    const bracket = r.brackets.find(row => row.max === null || taxable <= row.max * 100);
    // Mesmo no máximo técnico, 8 componentes × 10^11 × 3000 < 2^53.
    const normalRaw = bracket.fixed * 100 * SCALE + (taxable - bracket.min * 100) * bracket.rate;
    const autonomousRaw = autonomousBase * r.autonomousRate;
    const rawTax = normalRaw + autonomousRaw;
    const irps = r.operation === 'combined' ? quantize(rawTax, SCALE, r.totalRound)
      : quantize(normalRaw, SCALE, r.ordinaryRound) + quantize(autonomousRaw, SCALE, r.autonomousRound);
    return {
      gross, inssBase, workerRate, workerInss, employerInss, nonSubjectMeal, nonSubjectTransport,
      nonSubjectFamily, nonSubject, exempt, taxable, autonomousBase, normalRaw, autonomousRaw,
      rawTax, irps, net: gross - workerInss - irps - deductions, employerCost: gross + employerInss,
      netBeforeTax: gross - workerInss - deductions, bracket, allocated,
      exceptional: vacation > threshold || christmas > threshold
    };
  }

  // Entrada mensal já agregada. Os acumulados são exclusões anteriores de cada rubrica.
  function monthly(input) {
    const v = mathCore.fields(input, ['b', 'a', 't', 'o', 'f', 'n', 'd', 'p', 'prior_a', 'prior_t',
      'excluded_p_fiscal', 'excluded_p_contrib'], ['status', 'profile', 'fact_date', 'allow_exceptional']);
    const { status = 'normal', profile = 'R1', allow_exceptional = false } = input;
    if (typeof profile !== 'string' || !Object.hasOwn(profiles, profile)) throw new RangeError('Perfil inválido.');
    const r = profiles[profile];
    const { fact_date = r.start } = input;
    mathCore.dateInRange(fact_date, r.start, r.end);
    if (typeof status !== 'string' || !Object.hasOwn(r.workerRates, status)) throw new RangeError('Situação contributiva inválida.');
    const { excluded_p_fiscal: fiscal, excluded_p_contrib: excludedContribution, ...amounts } = v;
    const { b, a, t, o, f, n, d, p, prior_a, prior_t } = amounts;
    if (prior_a > r.mealYear || prior_t > r.transportYear) throw new RangeError('Acumulado inválido.');
    if (Math.max(fiscal, excludedContribution) > p) throw new RangeError('Exclusão superior à prestação.');
    const row = calculateCents(b, { meal: a, transport: t, other: o, vacation: f, christmas: n,
      deductions: d, socialBenefits: p, fiscal, excludedContribution, priorA: prior_a, priorT: prior_t,
      family: 0, familyLimit: 0, exemption: 'ordinary', status }, r);
    if (typeof allow_exceptional !== 'boolean' || (row.exceptional && !allow_exceptional))
      throw new RangeError('É necessária indicação expressa de cenário excepcional.');
    return { ...amounts, g: row.gross, bi: row.inssBase, ss: row.workerInss, emp: row.employerInss,
      ea: row.nonSubjectMeal, et: row.nonSubjectTransport, taxable: row.taxable, autonomous: row.autonomousBase,
      allocated_ss_natal: row.allocated, irps: row.irps, net: row.net, cost: row.employerCost,
      raw_ordinary: fraction(row.normalRaw, SCALE), raw_autonomous: fraction(row.autonomousRaw, SCALE),
      raw_tax: fraction(row.rawTax, SCALE), net_before_deductions: row.net + d, negative_net: row.net < 0,
      exceptional: row.exceptional, profile, status, policy_version: r.version, fact_date,
      notice: r.notice + (row.exceptional ? ' Gratificação excepcional, apenas para simulação.' : '') };
  }

  function display(base, values, row) {
    const { allocated, exceptional, workerRate, bracket, normalRaw, autonomousRaw, rawTax, netBeforeTax, ...amounts } = row;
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
    return result;
  }

  function calculate(input) {
    const values = parse(input);
    const base = toCents(input.base, 'O vencimento base');
    return display(base, values, calculateCents(base, values));
  }

  function inverseCuts(values, span) {
    const r = R1;
    // Entre cortes a base autónoma é constante e a tabela é contínua.
    // Em 200 cêntimos a SS cresce no máximo 16 e o líquido antes do
    // arredondamento fiscal ganha pelo menos 184 × 70% = 128,8 cêntimos.
    const rate = r.workerRates[values.status];
    const afterSS = span - Math.ceil(span * rate / SCALE);
    const maxRate = Math.max(...r.brackets.map(row => row.rate));
    const continuous = r.brackets.every((row, i) => {
      if (!i) return row.min === 0 && row.fixed === 0;
      const prev = r.brackets[i - 1];
      return prev.max === row.min &&
        (row.fixed - prev.fixed) * SCALE === (row.min - prev.min) * prev.rate;
    });
    if (!continuous || r.operation !== 'combined' || r.excessPolicy !== 'all_ordinary' ||
        r.christmasAllocation !== 'ordinary' || r.workerRound[0] !== 1 || r.workerRound[1] !== 'half_up' ||
        r.totalRound[1] !== 'ceil' || afterSS * (SCALE - maxRate) < r.totalRound[0] * SCALE ||
        !Number.isSafeInteger(r.bonusThreshold) || r.bonusThreshold <= 0 ||
        !Number.isSafeInteger(MAX_CENTS * r.bonusThreshold)) {
      throw new RangeError('Perfil fora das hipóteses validadas para a procura inversa.');
    }
    // Primeiro B inteiro com floor(B × limiar / escala) >= gratificação.
    const cut = amount => Math.min(MAX_CENTS + 1, quantize(amount * SCALE, r.bonusThreshold, [1, 'ceil']));
    return [...new Set([0, cut(values.vacation), cut(values.christmas), MAX_CENTS + 1])].sort((a, b) => a - b);
  }

  function solveInverse(input) {
    const values = parse(input);
    const target = toCents(input.targetNet, 'O líquido pretendido');
    const span = 200;
    const cuts = inverseCuts(values, span);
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
      for (let base = low; base < cuts[i] && base <= low + span; base += 1) {
        const row = calculateCents(base, values);
        if (row.net >= target) return display(base, values, row);
      }
    }
    throw new RangeError('Nenhum vencimento base no intervalo suportado atinge o líquido pretendido.');
  }

  function service(direction, amount, profile = 'undetermined') {
    if (!SERVICE_PROFILES.includes(profile)) throw new RangeError('Enquadramento do prestador inválido.');
    // Art. 38.º, n.º 6, e art. 45.º, n.º 1, al. b). Convenção ao cêntimo por pagamento.
    const value = toCents(amount);
    const retained = gross => quantize(gross * R1.serviceRate, SCALE, R1.serviceRound);
    if (direction !== 'gross' && direction !== 'net') throw new RangeError('Tipo de cálculo inválido.');
    const gross = direction === 'gross' ? value
      : lowerBound(0, MAX_CENTS + 1, x => x - retained(x) >= value);
    if (gross > MAX_CENTS) throw new RangeError('O valor bruto necessário excede 1 000 000 000 Kz.');
    const withholding = retained(gross);
    const nature = {
      undetermined: 'A natureza depende do enquadramento do prestador.',
      accounting: 'Retenção provisória, dedutível à colecta definitiva.',
      'no-accounting': 'Retenção liberatória para este pagamento, nos termos do art. 38.º, n.º 7.',
      nonresident: 'Retenção liberatória definitiva, nos termos do art. 38.º, n.º 8.'
    }[profile];
    return { year: 2027, regime: 'IRPS', category: 'B', currency: 'AOA', gross: gross / 100,
      withholding: withholding / 100, rate: R1.serviceRate / SCALE, net: (gross - withholding) / 100, profile, nature };
  }

  return Object.freeze({
    monthly, profiles, calculate, solveInverse, service, brackets: Object.freeze(brackets),
    fields: Object.freeze(FIELDS), exemptions: Object.freeze(EXEMPTIONS), serviceProfiles: Object.freeze(SERVICE_PROFILES)
  });
})();
