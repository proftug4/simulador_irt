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
    return { annual, o, minimum, guarantees, grid, estimate: String(estimate), complete, objective,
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
      return { values: row, pareto: members.has(row), equal_vector_count: groups.get(signature(row)) || 0,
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

  return Object.freeze({ run, search, pareto, summary, deltas, estimate, bounds, stepDefault });
})();
