// Pesquisa discreta de cenários anuais regulares. Todos os montantes em cêntimos.
const optimiser2027 = (() => {
  'use strict';
  const { integer, fraction, freeze } = mathCore;
  const axes = ['b', 'a', 't'];
  const metrics = ['net_month', 'min_ordinary', 'min_effective', 'net_year'];
  const annualKeys = ['b', 'a', 't', 'o', 'f', 'n', 'net_month', 'cost_month', 'net_year', 'cost_year',
    'min_effective', 'min_ordinary', 'min_excluding_bonus', 'ss', 'emp', 'irps', 'g', 'bi', 'ea', 'et'];
  const money = [...annualKeys, 'gross_month', 'month_irps', 'month_ss', 'month_emp'];
  const bounds = freeze({ visits: 500000, evaluations: 50000, comparisons: 10000000 });
  const stepDefault = 1000 * mathCore.CENTS;

  function check(ok, error) {
    if (!ok) throw new RangeError(error);
  }

  function record(obj, allowed) {
    check(obj && typeof obj === 'object' && !Array.isArray(obj), 'Objecto esperado.');
    const proto = Object.getPrototypeOf(obj);
    check(!proto || !Object.getPrototypeOf(proto), 'Objecto simples esperado.');
    for (const k of Reflect.ownKeys(obj)) {
      const d = Object.getOwnPropertyDescriptor(obj, k);
      check(allowed.includes(k) && d.enumerable && d.value !== undefined, 'Parâmetro inválido.');
    }
    return obj;
  }

  function amount(value) {
    check(Number.isSafeInteger(value) && value >= 0, 'Montante inválido.');
    return value;
  }

  // Contagem sem materializar a malha. Acrescentar só os extremos do domínio global.
  function axis(spec) {
    record(spec, ['min', 'max', 'step', 'anchor']);
    const { min, max, step = stepDefault, anchor = min } = spec;
    [min, max, step, anchor].forEach(integer);
    check(min <= max && step > 0, 'Intervalo ou passo inválido.');
    const first = min + ((anchor - min) % step + step) % step;
    const regular = first > max ? 0 : Math.floor((max - first) / step) + 1;
    const size = regular + Number(first !== min) + Number(max !== min && (max - anchor) % step !== 0);
    return { min, max, anchor, step, size };
  }

  function onAxis(v, x, step) {
    return v >= x.min && v <= x.max && (v === x.min || v === x.max || (v - x.anchor) % step === 0);
  }

  function* points(x, centre, refinement) {
    const step = refinement ? refinement.step : x.step;
    const lo = refinement ? Math.max(x.min, centre - refinement.radius) : x.min;
    const hi = refinement ? Math.min(x.max, centre + refinement.radius) : x.max;
    if (lo === x.min && (lo - x.anchor) % step !== 0) yield lo;
    const start = lo + ((x.anchor - lo) % step + step) % step;
    for (let value = start; value <= hi; value += step) yield value;
    if (hi === x.max && hi !== x.min && (hi - x.anchor) % step !== 0) yield hi;
  }

  function directions(fifth) {
    check([undefined, 'b', 'min_ordinary'].includes(fifth), 'Quinto objectivo inválido.');
    return ['net_month', 'net_year', 'cost_month', 'cost_year', ...(fifth ? [fifth] : [])];
  }

  function vector(row, keys) {
    return keys.map(k => {
      check(Number.isSafeInteger(row[k]), 'Objectivo fora da precisão.');
      return k === 'cost_month' || k === 'cost_year' ? -row[k] : row[k];
    });
  }

  // Actualizar a fronteira por inserção. Os vectores iguais conservam todas as composições.
  function skyline(keys) {
    let front = [], comparisons = 0;
    const groups = new Map();
    function add(row) {
      const v = vector(row, keys);
      const key = v.join(',');
      const group = groups.get(key);
      if (group) {
        group.push(row);
        return;
      }
      const kept = [];
      for (const entry of front) {
        comparisons++;
        let better = false, worse = false;
        for (let i = 0; i < v.length; i++) {
          if (v[i] > entry.v[i]) better = true;
          if (v[i] < entry.v[i]) worse = true;
          if (better && worse) break;
        }
        // Por transitividade, um ponto dominado não pode dominar outro ponto da fronteira.
        if (!better) return;
        if (worse) kept.push(entry);
        else groups.delete(entry.key);
      }
      groups.set(key, [row]);
      kept.push({ v, key });
      front = kept;
    }
    return { add, width: () => front.length, count: () => comparisons, rows: () => [...groups.values()].flat() };
  }

  function pareto(rows, fifth) {
    const front = skyline(directions(fifth));
    rows.forEach(front.add);
    const selected = new Set(front.rows());
    return rows.filter(row => selected.has(row));
  }

  function summary(year) {
    const row = Object.fromEntries(annualKeys.map(k => [k, year[k]]));
    return { ...row, gross_month: year.normal.g, month_irps: year.normal.irps,
      month_ss: year.normal.ss, month_emp: year.normal.emp, profile: year.profile,
      state: 'simulacao_condicional_R1' };
  }

  function deltas(row, reference) {
    return Object.fromEntries(money.map(k => {
      const absolute = row[k] - reference[k];
      return [k, { absolute, percent: reference[k] === 0 ? null : fraction(100n * BigInt(absolute), reference[k]) }];
    }));
  }

  function plan(request, preview = false) {
    const q = record(request, ['mode', 'scenario', 'domain', 'reference', 'confirmed', 'minimum_pay',
      'preserve', 'contract_schedule_confirmed', 'fixed_gross', 'targets', 'cost', 'budget_year', 'fifth', 'refine', 'limits']);
    const { mode, scenario: s, domain, reference, confirmed, preserve = 'floor',
      targets = {}, limits = {}, refine, fifth, fixed_gross, budget_year, cost = 'cost_month' } = q;
    check(['M1', 'M2', 'M3'].includes(mode) && (preview || confirmed === true), 'Modo ou pressupostos por confirmar.');
    const rules = irps2027.profiles.R1;
    const minimum = q.minimum_pay === undefined ? rules.generalMinimumPay : integer(q.minimum_pay);
    check(minimum >= rules.generalMinimumPay, 'Regime de mínimo especial fora do âmbito.');
    const fixedAnnual = annual2027.prepare(s);
    check(s && ['new', 'existing'].includes(s.contract) && !s.exceptional &&
      (s.profile === undefined || s.profile === 'R1'), 'Só se admite o cenário regular R1.');
    const o = s.o ?? 0;
    const transfer = s.rights?.transfer_confirmed === true;
    const variables = transfer ? [...axes, 'o'] : axes;
    record(domain, variables);
    const grid = Object.fromEntries(variables.map(k => [k, axis(domain[k])]));
    const { b, a, t } = grid;
    check(b.min > 0, 'O vencimento base mínimo deve ser estritamente positivo.');
    check(a.max <= rules.mealMonth && t.max <= rules.transportMonth, 'Excesso de A/T reservado a comparação.');
    check(!(a.max && s.meal_calendar?.length === 0) && !(t.max && s.transport_calendar?.length === 0),
      'Rubrica sem calendário.');
    check(['floor', 'exact'].includes(preserve) && (preserve !== 'exact' || s.contract === 'existing'),
      'Preservação de base inválida.');
    const ref = mathCore.fields(reference, ['b', 'a', 't', 'o'], []);
    if (!Object.hasOwn(reference, 'o')) ref.o = o;
    if (s.contract === 'existing') {
      check(q.contract_schedule_confirmed === true, 'Confirme o calendário e as gratificações vigentes do contrato.');
      const rights = s.rights;
      check([...axes, 'o'].every(k => ref[k] === rights[k]), 'A referência deve reproduzir as rubricas originais.');
      check(b.min >= rights.b && (preserve !== 'exact' || (b.min === rights.b && b.max === rights.b)),
        'Base existente não preservada.');
      if (transfer) {
        check(o === rights.o && grid.o.min >= rights.min_o && grid.o.max === o,
          'Mantenha outros complementos entre o piso protegido e o original, incluindo o valor original.');
        check(a.min >= rights.a && t.min >= rights.t, 'Preserve os mínimos originais de alimentação e transporte.');
      }
      check(rights.restructure_confirmed || (a.min >= rights.a && t.min >= rights.t && o >= rights.o),
        'Reestruturação por confirmar.');
    }
    // A referência pode estar fora da grelha ou falhar o alvo. Não participa na selecção.
    const { o: refO, ...composition } = ref;
    const { rights, ...fixed } = s;
    const refYear = annual2027.calculate(composition, { ...fixed, contract: 'unspecified', o: refO });
    record(targets, metrics);
    const guarantees = Object.entries(targets);
    for (const [, value] of guarantees) amount(value);
    check(mode === 'M2' || q.cost === undefined, 'Objectivo de custo incompatível.');
    check(['cost_month', 'cost_year'].includes(cost), 'Custo inválido.');
    check(mode !== 'M2' || guarantees.length, 'Falta o alvo líquido.');
    if (mode === 'M1') amount(fixed_gross);
    else check(fixed_gross === undefined, 'Bruto fixo reservado a M1.');
    if (mode === 'M3') amount(budget_year);
    else check(budget_year === undefined, 'Orçamento reservado a M3.');
    record(limits, Object.keys(bounds));
    const budget = { ...bounds, ...limits };
    for (const k of Object.keys(bounds))
      check(integer(budget[k]) > 0 && budget[k] <= bounds[k], 'Limite técnico inválido.');
    let refinement = null;
    if (refine !== undefined) {
      record(refine, ['step', 'radius', 'centres']);
      refinement = { step: 100 * mathCore.CENTS, radius: stepDefault, centres: 8, ...refine };
      const { step, radius, centres } = refinement;
      check(integer(step) > 0 && integer(radius) > 0 && integer(centres) > 0 && centres <= 64 &&
        variables.every(k => grid[k].min === grid[k].max || step < grid[k].step), 'Refinamento inválido.');
    }
    const estimate = BigInt(grid.o?.size ?? 1) * BigInt(a.size) * BigInt(t.size) * BigInt(mode === 'M1' ? 1 : b.size);
    const complete = variables.every(k => grid[k].size === grid[k].max - grid[k].min + 1);
    const objective = mode === 'M1' ? 'net_month' : mode === 'M2' ? cost : 'net_year';
    // O percorre o ciclo exterior. Conservar apenas a última preparação anual.
    const options = { ...fixed, meal_calendar: refYear.meal_calendar, transport_calendar: refYear.transport_calendar };
    const original = rights && { ...rights };
    let lastO = o, evaluate = fixedAnnual;
    function annual({ b, a, t, o: candidateO }) {
      if (candidateO !== lastO) {
        evaluate = annual2027.prepare({ ...options, rights: original, o: candidateO });
        lastO = candidateO;
      }
      return evaluate({ b, a, t });
    }
    return { annual, referenceOrdinary: refYear.ordinary_month_net, o, minimum, guarantees, grid, estimate: String(estimate), complete, objective,
      budget, refinement, mode, fixed_gross, budget_year, keys: directions(fifth), reference: summary(refYear), referenceNotices: refYear.notices,
      rights: rights ? { ...rights } : null,
      scenario: { contract: s.contract, preserve, status: refYear.status, profile: refYear.profile,
        policy_version: refYear.policy_version, notice: rules.notice, meal_calendar: refYear.meal_calendar,
        transport_calendar: refYear.transport_calendar, pf_bp: refYear.pf_bp, pn_bp: refYear.pn_bp,
        f_month: refYear.f_month, n_month: refYear.n_month, o } };
  }

  function centres(rows, keys, limit) {
    const chosen = new Set();
    if (!rows.length) return [];
    const ordered = [...rows].sort((x, y) => x.cost_year - y.cost_year || x.net_year - y.net_year ||
      x.b - y.b || x.a - y.a || x.t - y.t);
    for (const key of keys) {
      const sign = key.startsWith('cost') ? -1 : 1;
      chosen.add(rows.reduce((x, y) => sign * y[key] > sign * x[key] ? y : x));
      if (chosen.size === limit) break;
    }
    for (let j = 0; j < limit && chosen.size < limit; j++)
      chosen.add(ordered[Math.floor((ordered.length - 1) * j / Math.max(1, limit - 1))]);
    return [...chosen];
  }

  function* candidates(p, centre) {
    const refine = centre && p.refinement;
    const { b, a, t } = p.grid;
    const complements = p.grid.o ? points(p.grid.o, centre?.o, refine) : [p.o];
    for (const o of complements) yield* slice(o);

    function* slice(o) {
      if (p.mode === 'M1') {
        for (const av of points(a, centre?.a, refine)) for (const tv of points(t, centre?.t, refine)) {
          const bv = p.fixed_gross - o - av - tv;
          const local = !refine || Math.abs(bv - centre.b) <= refine.radius;
          yield local && onAxis(bv, b, refine ? refine.step : b.step) ? { b: bv, a: av, t: tv, o } : null;
        }
      } else {
        for (const bv of points(b, centre?.b, refine)) for (const av of points(a, centre?.a, refine))
          for (const tv of points(t, centre?.t, refine)) yield { b: bv, a: av, t: tv, o };
      }
    }
  }

  // Um gerador permite suspender a enumeração no Worker e devolver o prefixo concluído.
  function* search(request) {
    const p = plan(request);
    const front = skyline(p.keys);
    const seen = new Set(), rows = [];
    let best = [], visits = 0, evaluations = 0, stop = null, stage = 'grid';
    const progress = () => ({ stage, estimate: p.estimate, visits, evaluations,
      feasible: rows.length, comparisons: front.count() });
    const orderedFront = () => {
      const set = new Set(front.rows());
      return rows.filter(row => set.has(row));
    };
    function* scan(centre) {
      for (const item of candidates(p, centre)) {
        if (visits % 32 === 0 && (yield progress())) { stop = 'cancelled'; return; }
        if (visits >= p.budget.visits) { stop = 'visits'; return; }
        visits++;
        if (!item) continue;
        if (p.grid.o && p.o - item.o > annual2027.transferCapacity(p.rights, item.a, item.t,
          p.scenario.meal_calendar.length, p.scenario.transport_calendar.length)) continue;
        const key = [item.b, item.a, item.t, item.o].join(',');
        if (seen.has(key)) continue;
        if (evaluations >= p.budget.evaluations) { stop = 'evaluations'; return; }
        // Reservar o pior custo da inserção antes de a iniciar. Nunca publicar uma fronteira a meio.
        if (front.count() + front.width() > p.budget.comparisons) { stop = 'comparisons'; return; }
        seen.add(key);
        evaluations++;
        let year;
        try { year = p.annual(item); }
        catch (error) {
          if (error instanceof annual2027.RightsError) continue;
          throw error;
        }
        if (year.comparison_only || year.month_rows.some(m => m.g - m.f - m.n < p.minimum) ||
            p.guarantees.some(([k, v]) => year[k] < v) ||
            (p.mode === 'M3' && year.cost_year > p.budget_year)) continue;
        const row = summary(year);
        front.add(row);
        rows.push(row);
        const gain = best.length ? (row[p.objective] - best[0][p.objective]) * (p.mode === 'M2' ? -1 : 1) : 1;
        if (gain > 0) best = [row];
        if (!gain) best.push(row);
      }
    }
    yield* scan(null);
    const initial = { ...progress(), frontier: orderedFront(), best: [...best], complete: !stop };
    let selected = [];
    if (!stop && p.refinement && !p.complete && initial.frontier.length) {
      stage = 'refinement';
      selected = centres(initial.frontier, p.keys, p.refinement.centres);
      for (const centre of selected) {
        yield* scan(centre);
        if (stop) break;
      }
    }
    const frontier = orderedFront();
    const certified = !stop && p.complete;
    const coverage = stop ? 'partial' : certified ? 'cent' : selected.length ? 'sample' : 'grid';
    const status = rows.length ? (certified ? 'optimal' : 'best_observed')
      : certified ? 'infeasible' : 'none_observed';
    const groups = new Map();
    const signature = row => vector(row, p.keys).join(',');
    for (const row of frontier) {
      const key = signature(row);
      groups.set(key, (groups.get(key) || 0) + 1);
    }
    const members = new Set(frontier);
    function report(row) {
      check(rowSet.has(row), 'Composição fora dos resultados.');
      let transfer;
      if (p.grid.o) {
        const year = p.annual(row);
        const ordinaryDeltas = year.ordinary_month_net.map((net, i) => net - p.referenceOrdinary[i]);
        transfer = { amount: p.o - row.o, protected: p.rights.min_o, ordinaryDeltas,
          lossMonths: ordinaryDeltas.flatMap((delta, i) => delta < 0 ? [i + 1] : []) };
      }
      return { ...(transfer && { transfer }), values: row, pareto: members.has(row), equal_vector_count: groups.get(signature(row)) || 0,
        deltas: deltas(row, p.reference),
        slack: Object.fromEntries(p.guarantees.map(([k, v]) => [k, row[k] - v])),
        remaining: p.mode === 'M3' ? p.budget_year - row.cost_year : null };
    }
    const rowSet = new Set(rows);
    const metadata = { ...progress(), coverage, status, stop, certified, initialComplete: initial.complete,
      initialCount: initial.evaluations, initialFrontier: initial.frontier.length, frontierCount: frontier.length,
      bestCount: best.length, centres: selected.length, grid: p.grid, refinement: p.refinement, budget: p.budget,
      objective: p.objective, mode: p.mode, dimensions: p.keys, scenario: p.scenario, minimum_pay: p.minimum,
      targets: Object.fromEntries(p.guarantees), fixed_gross: p.fixed_gross, budget_year: p.budget_year,
      rights: p.rights, reference: p.reference, referenceNotices: p.referenceNotices,
      referenceDominated: frontier.some(row => {
        const v = vector(row, p.keys), ref = vector(p.reference, p.keys);
        return v.every((x, i) => x >= ref[i]) && v.some((x, i) => x > ref[i]);
      }) };
    const referenceReport = { values: p.reference, dominated: metadata.referenceDominated,
      equal_vector_count: groups.get(signature(p.reference)) || 0, deltas: deltas(p.reference, p.reference) };
    return { metadata, initial, rows, frontier, best, report, referenceReport };
  }

  function run(request) {
    const iterator = search(request);
    let result = iterator.next();
    while (!result.done) result = iterator.next();
    return result.value;
  }
  // Mesmo plano da pesquisa, sem iniciar avaliações de candidatos ou confirmar pressupostos.
  function estimate(request) {
    const { estimate, grid, budget, complete, refinement } = plan(request, true);
    return { estimate, grid, budget, complete, refinement };
  }

  // Os extremos usam o motor anual sem pisos contratuais, apenas para obter
  // limites exteriores. Nenhum teste de monotonia do líquido entra na prova.
  function envelope(p, edge) {
    const { b, a, t, o } = p.grid;
    const { status, meal_calendar, transport_calendar, pf_bp, pn_bp, f_month, n_month } = p.scenario;
    return annual2027.calculate({ b: b[edge], a: a[edge], t: t[edge] },
      { status, meal_calendar, transport_calendar, pf_bp, pn_bp, f_month, n_month, o: o ? o[edge] : p.o });
  }

  function invalidInput(error) {
    if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
    return { status: 'invalid_input', reasons: [error.message],
      advice: 'Reveja os campos, intervalos, autorizações e limites de exclusão. Preserve os direitos declarados.' };
  }

  function capacity(p) {
    return annual2027.transferCapacity(p.rights, p.grid.a.max, p.grid.t.max,
      p.scenario.meal_calendar.length, p.scenario.transport_calendar.length);
  }

  function preflight(request) {
    try {
      const p = plan(request, true);
      const low = envelope(p, 'min'), high = envelope(p, 'max');
      const reasons = [], warnings = [];
      const r = p.rights;
      const minGross = p.grid.o ? Math.max(low.normal.g, low.b + r.a + r.t + r.o) : low.normal.g;
      const maxGross = high.normal.g;
      const fixed = p.mode === 'M1';
      if (fixed && (p.fixed_gross < minGross || p.fixed_gross > maxGross))
        reasons.push('Bruto fixo fora da soma possível das rubricas. Reveja o bruto ou alargue os intervalos livres.');
      const ordinary = high.month_rows.map(m => m.g - m.f - m.n);
      const normalMax = fixed ? Math.min(maxGross, p.fixed_gross) : maxGross;
      const ordinaryMax = Math.min(normalMax, ...ordinary);
      if (ordinaryMax < p.minimum)
        reasons.push('O bruto de pelo menos um mês fica abaixo do piso. Aumente o base máximo ou o bruto disponível.');
      if (r && (high.f < r.min_f || high.n < r.min_n))
        reasons.push('O base máximo não cobre os mínimos de férias ou Natal. Reveja o limite superior do base.');
      const annualMax = Math.min(high.g, normalMax * high.month_rows.length + high.f + high.n);
      if (r && r.min_gross_year > annualMax)
        reasons.push('O bruto anual garantido ultrapassa o máximo alcançável. Aumente os meios disponíveis.');
      const minCost = Math.max(low.cost_year, r?.min_gross_year ?? 0, low.month_rows.length * p.minimum);
      if (p.mode === 'M3' && p.budget_year < minCost)
        reasons.push('O orçamento fica abaixo do custo mínimo necessário. Aumente o orçamento.');
      const ceilings = { net_month: normalMax, min_ordinary: ordinaryMax,
        min_effective: Math.min(...high.month_rows.map(m => m.g)), net_year: annualMax };
      for (const [key, target] of p.guarantees) {
        if (target > ceilings[key])
          reasons.push('O alvo de líquido excede o bruto possível. Amplie os limites livres ou reveja o objectivo adicional.');
      }
      const room = p.grid.o ? capacity(p) : null;
      if (p.grid.o && room < p.o - r.min_o)
        warnings.push('A margem anual de alimentação e transporte limita a transferência. Conserve a parte sem reposição.');
      if (BigInt(p.estimate) > BigInt(Math.min(p.budget.visits, p.budget.evaluations)))
        warnings.push('A grelha pode exceder o orçamento de pesquisa. Aumente o passo ou focalize os intervalos livres.');
      if (!p.complete) warnings.push('Pesquisa aproximada. Se faltar uma proposta, reveja passos, âncoras e limites livres.');
      return { status: reasons.length ? 'infeasibility_proven' : warnings.length ? 'warning' : 'ok',
        reasons, warnings, scope: 'declared_domain', minGross, maxGross, minCost, annualMax, ceilings,
        transferCapacity: room, estimate: p.estimate, grid: p.grid, budget: p.budget,
        complete: p.complete, refinement: p.refinement };
    } catch (error) { return invalidInput(error); }
  }

  // Uma sugestão de domínio editável, sem substituir os limites de um pedido avançado.
  function suggest(input, baseMinimum) {
    try {
      check(input && typeof input === 'object' && !Object.hasOwn(input, 'domain') && !Object.hasOwn(input, 'refine'),
        'Para limites ou refinamento próprios use a validação do pedido avançado.');
      const policy = irps2027.profiles.R1;
      const { scenario, reference, mode } = input;
      check(scenario && typeof scenario === 'object', 'Indique o cenário anual.');
      annual2027.prepare(scenario);
      const r = scenario.rights;
      const base = integer(baseMinimum ?? r?.b ?? policy.generalMinimumPay);
      const interval = (min, max) => ({ min, max, anchor: min, step: stepDefault });
      const domain = { b: interval(base, base),
        a: interval(r?.a ?? 0, scenario.meal_calendar?.length === 0 ? 0 : policy.mealMonth),
        t: interval(r?.t ?? 0, scenario.transport_calendar?.length === 0 ? 0 : policy.transportMonth) };
      if (r?.transfer_confirmed) domain.o = interval(r.min_o, r.o);
      const request = { ...input, domain };
      const p = plan(request, true);
      const ceiling = mathCore.MAX_AMOUNT * mathCore.CENTS;
      const original = p.o + domain.a.min + domain.t.min;
      const exact = input.preserve === 'exact';
      if (domain.o) {
        domain.o.min = Math.max(domain.o.min, p.o - capacity(p));
        domain.o.anchor = p.o;
      }
      // B maximal nécessaire en M1 (la redistribution ne peut réduire A+T+O).
      // En M3 le coût inclut au moins douze fois B.
      let upper = base;
      const probes = [];
      if (!exact && mode === 'M1') upper = input.fixed_gross - original;
      if (!exact && mode === 'M3') upper = Math.floor(input.budget_year / 12);
      if (!exact && mode === 'M2') {
        upper = Math.min(ceiling, Math.max(base, reference.b,
          ...p.guarantees.map(([key, value]) => key === 'net_year' ? Math.ceil(value / 12) : value)));
        // Sondes à A/T minimaux et O inchangé. Un succès donne un point
        // d'appui et non une preuve que les bases supérieures sont inutiles.
        for (;;) {
          probes.push(upper);
          try {
            const y = p.annual({ b: upper, a: domain.a.min, t: domain.t.min, o: p.o });
            if (y.month_rows.every(m => m.g - m.f - m.n >= p.minimum) &&
                p.guarantees.every(([key, v]) => y[key] >= v)) break;
          } catch (error) {
            if (!(error instanceof annual2027.RightsError)) throw error;
          }
          if (upper === ceiling) break;
          upper = Math.min(ceiling, upper + Math.max(stepDefault, Math.ceil(upper / 4)));
        }
      }
      domain.b.max = Math.max(base, Math.min(upper, ceiling));
      if (mode === 'M1') domain.b.anchor = domain.b.max;
      // Se B for exacto, alinhar um par A/T com o bruto pedido mesmo
      // quando a diferença para a referência não é múltipla do passo.
      if (mode === 'M1' && exact) {
        const extra = input.fixed_gross - base - original;
        const da = Math.min(domain.a.max - domain.a.min, extra);
        if (extra >= 0 && extra - da <= domain.t.max - domain.t.min) {
          domain.a.anchor += da;
          domain.t.anchor += extra - da;
        }
      }
      const sampled = Object.keys(domain).filter(k => k !== 'b' || mode !== 'M1');
      const targetSize = BigInt(Math.min(3000, p.budget.visits, p.budget.evaluations));
      const size = () => sampled.reduce((n, key) => n * BigInt(axis(domain[key]).size), 1n);
      while (size() > targetSize) {
        const adjustable = sampled.filter(k => domain[k].step < domain[k].max - domain[k].min);
        if (!adjustable.length) break;
        const key = adjustable.reduce((a, b) => axis(domain[a]).size >= axis(domain[b]).size ? a : b);
        const x = domain[key];
        x.step = Math.min(ceiling, x.step * 2);
      }
      // Os passos duplicados continuam múltiplos do passo de B reconstruído.
      const step = Math.min(...sampled.filter(k => domain[k].max > domain[k].min).map(k => domain[k].step));
      if (Number.isFinite(step)) {
        if (mode === 'M1') domain.b.step = step;
        request.refine = { step: Math.floor(step / 2), radius: step, centres: 3 };
      }
      const diagnostic = preflight(request);
      if (diagnostic.status === 'invalid_input') return diagnostic;
      return { request, probes, heuristic: true, diagnostic,
        notice: 'Sugestão inicial editável. A cobertura refere-se apenas ao domínio indicado. Confirme os pressupostos antes de executar.' };
    } catch (error) { return invalidInput(error); }
  }

  return Object.freeze({ suggest, preflight, run, search, pareto, summary, deltas, estimate, bounds, stepDefault });
})();
