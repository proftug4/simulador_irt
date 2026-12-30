// Exercício regular completo. Carregar depois de math_core.js e irps.js.
const annual2027 = (() => {
  'use strict';
  const { RATE_SCALE, fields, integer, fraction, quantize } = mathCore;
  const months = Object.freeze(Array.from({ length: 12 }, (_, i) => i + 1));
  const totals = ['g', 'bi', 'ss', 'emp', 'irps', 'net', 'cost', 'ea', 'et'];

  function month(m) {
    if (!Number.isInteger(m) || m < 1 || m > months.length) throw new RangeError('Mês inválido.');
    return m;
  }

  function calendar(input) {
    if (!Array.isArray(input) || ![0, 11, 12].includes(input.length))
      throw new RangeError('Indica 11 ou 12 meses, ou nenhum para uma rubrica inexistente.');
    const copy = Array.from(input, month);
    if (new Set(copy).size !== copy.length) throw new RangeError('Mês repetido.');
    return Object.freeze(copy.sort((a, b) => a - b));
  }

  // Os pressupostos são fornecidos pelo consumidor. Não inferir admissibilidade.
  function rights(contract, input) {
    if (contract !== 'existing') {
      if (!['new', 'unspecified'].includes(contract) || input !== undefined)
        throw new RangeError('Enquadramento ou direitos incompatíveis.');
      return null;
    }
    const keys = ['b', 'a', 't', 'o', 'min_f', 'min_n'];
    const floors = fields(input, keys, ['min_gross_year', 'restructure_confirmed', 'min_o', 'transfer_confirmed']);
    const { min_gross_year, restructure_confirmed = false } = input;
    if (!keys.every(k => Object.hasOwn(input, k)) || !Object.hasOwn(input, 'min_gross_year') ||
        !Number.isSafeInteger(min_gross_year) || min_gross_year <= 0 ||
        !floors.min_f || !floors.min_n || typeof restructure_confirmed !== 'boolean')
      throw new RangeError('Indica as rubricas existentes e os pisos das gratificações e do bruto anual.');
    if (Object.hasOwn(input, 'min_o') || Object.hasOwn(input, 'transfer_confirmed')) {
      if (!restructure_confirmed || input.transfer_confirmed !== true || integer(input.min_o) > floors.o)
        throw new RangeError('Confirme a transferência e indique a parcela protegida entre zero e o complemento original.');
      floors.min_o = input.min_o;
      floors.transfer_confirmed = true;
    }
    return { ...floors, min_gross_year, restructure_confirmed };
  }

  // Reposição pelos aumentos efectivos de A/T, em mês normal e em doze meses.
  function transferCapacity(rights, a, t, mealMonths, transportMonths) {
    const da = a - rights.a, dt = t - rights.t;
    return Math.min(da + dt, Math.floor((mealMonths * da + transportMonths * dt) / months.length));
  }

  // Distinguir uma composição inadmissível de erros de parâmetros ou de cálculo.
  class RightsError extends RangeError {}

  function prepare(options = {}) {
    const allowed = ['o', 'status', 'profile', 'meal_calendar', 'transport_calendar',
      'pf_bp', 'pn_bp', 'f_month', 'n_month', 'exceptional', 'contract', 'rights'];
    if (!options || typeof options !== 'object' || Array.isArray(options))
      throw new TypeError('Cenário inválido.');
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== null && Object.getPrototypeOf(prototype) !== null)
      throw new TypeError('Indica um objecto simples de parâmetros anuais.');
    const config = Object.create(null);
    for (const key of Reflect.ownKeys(options)) {
      const descriptor = Object.getOwnPropertyDescriptor(options, key);
      if (!allowed.includes(key) || !descriptor.enumerable || descriptor.value === undefined)
        throw new TypeError('Parâmetro anual desconhecido ou indefinido.');
      config[key] = descriptor.value;
    }
    const { profile = 'R1', status = 'normal', exceptional = false, contract = 'unspecified',
      o = 0, f_month = 7, n_month = 11, meal_calendar = months, transport_calendar = months } = config;
    integer(o);
    month(f_month);
    month(n_month);
    const meal = calendar(meal_calendar);
    const transport = calendar(transport_calendar);
    const floors = rights(contract, config.rights);
    if (floors?.transfer_confirmed && (o < floors.min_o || o > floors.o))
      throw new RightsError('Complemento fora do intervalo de transferência autorizado.');
    if (typeof profile !== 'string' || !Object.hasOwn(irps2027.profiles, profile))
      throw new RangeError('Perfil anual inválido.');
    const r = irps2027.profiles[profile];
    if (typeof status !== 'string' || !Object.hasOwn(r.workerRates, status))
      throw new RangeError('Situação contributiva inválida.');
    const { pf_bp = r.defaultBonus, pn_bp = r.defaultBonus } = config;
    if (typeof exceptional !== 'boolean' || ![pf_bp, pn_bp].every(Number.isSafeInteger) ||
        Math.min(pf_bp, pn_bp) < r.legalBonusMin ||
        (!exceptional && Math.max(pf_bp, pn_bp) > r.regularBonusMax))
      throw new RangeError('Percentagens inválidas ou simulação excepcional por assinalar.');
    const dates = months.map(m => r.start.slice(0, 4) + '-' + String(m).padStart(2, '0') + '-01');
    // O mensal exige a marca quando se ultrapassa o limiar fiscal. A validação
    // anterior já protege, independentemente, o máximo do cenário regular.
    const aboveThreshold = Math.max(pf_bp, pn_bp) > r.bonusThreshold;
    const common = { o, status, profile, allow_exceptional: exceptional || aboveThreshold };
    const hypothetical = exceptional || profile !== 'R1';

    // Só B, A e T variam. Cada chamada começa em Janeiro sem saldos anteriores.
    return function evaluate(composition) {
      const { b, a, t } = fields(composition, ['b', 'a', 't'], []);
      if ((a && !meal.length) || (t && !transport.length))
        throw new RangeError('Rubrica paga sem calendário.');
      const bonus = bp => integer(quantize(BigInt(b) * BigInt(bp), RATE_SCALE, r.bonusRound));
      const f = bonus(pf_bp), n = bonus(pn_bp);
      if (floors && (b < floors.b || f < floors.min_f || n < floors.min_n ||
          (!floors.restructure_confirmed && (a < floors.a || t < floors.t || o < floors.o))))
        throw new RightsError('Redução de base, gratificações ou rubricas protegidas.');
      if (floors?.transfer_confirmed && (a < floors.a || t < floors.t ||
          floors.o - o > transferCapacity(floors, a, t, meal.length, transport.length)))
        throw new RightsError('Aumentos de alimentação e transporte insuficientes para repor o complemento.');
      const normal = irps2027.monthly({ ...common, b, a, t });
      const sum = Object.fromEntries(totals.map(k => [k, 0]));
      const rows = [], ordinary = [], withoutBonus = [];
      for (const m of months) {
        const input = { ...common, b, a: meal.includes(m) ? a : 0, t: transport.includes(m) ? t : 0,
          prior_a: sum.ea, prior_t: sum.et, fact_date: dates[m - 1] };
        const paid = m === f_month || m === n_month;
        const row = irps2027.monthly({ ...input, f: m === f_month ? f : 0, n: m === n_month ? n : 0 });
        rows.push(row);
        ordinary.push(paid ? irps2027.monthly(input).net : row.net);
        if (!paid) withoutBonus.push(row.net);
        for (const key of totals) sum[key] += row[key];
      }
      if (floors && sum.g < floors.min_gross_year) throw new RightsError('Bruto anual garantido em falta.');
      const aboveCap = a > r.mealMonth || t > r.transportMonth;
      const notices = [r.notice];
      if (exceptional) notices.push('Simulação excepcional, excluída da optimização.');
      if (aboveCap) notices.push('Prestação acima do limite mensal. Acumulação de exclusões condicionada.');
      if (contract === 'unspecified') notices.push('Pressupostos contratuais por verificar.');
      return {
        b, a, t, o, f, n, pf_bp, pn_bp, pf: fraction(pf_bp, RATE_SCALE), pn: fraction(pn_bp, RATE_SCALE),
        meal_calendar: meal, transport_calendar: transport, f_month, n_month,
        profile, status, policy_version: r.version, contract, exceptional, hypothetical, notices,
        comparison_only: hypothetical || aboveCap || contract === 'unspecified',
        normal, net_month: normal.net, cost_month: normal.cost, net_year: sum.net, cost_year: sum.cost,
        min_effective: Math.min(...rows.map(row => row.net)), min_ordinary: Math.min(...ordinary),
        min_excluding_bonus: Math.min(...withoutBonus), mean_net: fraction(sum.net, months.length),
        month_rows: rows, ordinary_month_net: ordinary, ...sum
      };
    };
  }

  return Object.freeze({ RightsError, prepare, transferCapacity, calculate: (composition, options) => prepare(options)(composition) });
})();
