const { test } = require('node:test');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const scripts = ['math_core', 'irps', 'annual', 'optimiser']
  .map(file => readFileSync(join(__dirname, '..', file + '.js'), 'utf8')).join('\n');
const [opt, annual] = runInNewContext(scripts + '\n[optimiser2027,annual2027]');
const axis = (min, max = min, step = 1) => ({ min, max, step });
const point = (b, a = 0, t = 0) => ({ b: axis(b), a: axis(a), t: axis(t) });
const basic = { mode: 'M2', targets: { net_month: 0 }, confirmed: true, scenario: { contract: 'new' },
  reference: { b: 20000000 }, domain: point(20000000) };
const run = patch => opt.run({ ...basic, ...patch });
const keys = rows => Array.from(rows, r => [r.b, r.a, r.t].join('/')).sort();

// Comparador quadrático independente, sem pré-ordenação, grelha ou poda do motor.
function nondominated(rows, fifth) {
  const v = r => [r.net_month, r.net_year, -r.cost_month, -r.cost_year, fifth ? r[fifth] : 0];
  return rows.filter(r => !rows.some(other => {
    const p = v(other), q = v(r);
    return p.every((x, i) => x >= q[i]) && p.some((x, i) => x > q[i]);
  }));
}

test('Força bruta ao cêntimo, três modalidades, quatro alvos e dois custos', () => {
  const domain = { b: axis(19999998, 20000002), a: axis(0, 2), t: axis(0, 2) };
  const scenario = { contract: 'new', meal_calendar: [1,2,3,4,5,6,8,9,10,11,12], pn_bp: 7501 };
  const years = [];
  for (let t = 0; t <= 2; t++) for (let a = 0; a <= 2; a++)
    for (let b = 19999998; b <= 20000002; b++) years.push(annual.calculate({ b, a, t }, scenario));
  function compare(patch, accept, objective, sign) {
    const result = run({ domain, scenario, ...patch });
    const ok = years.filter(accept);
    const best = Math.max(...ok.map(x => sign * x[objective]));
    assert.ok(ok.length);
    assert.deepEqual(keys(result.rows), keys(ok));
    assert.deepEqual(keys(result.best), keys(ok.filter(x => sign * x[objective] === best)));
    assert.deepEqual(keys(result.frontier), keys(nondominated(ok, patch.fifth)));
    assert.equal(result.metadata.coverage, 'cent');
    assert.equal(result.metadata.status, 'optimal');
    return result;
  }
  compare({ mode: 'M1', fixed_gross: 20000002 }, x => x.b + x.a + x.t === 20000002, 'net_month', 1);
  for (const k of ['net_month', 'net_year', 'min_ordinary', 'min_effective']) {
    for (const cost of ['cost_month', 'cost_year']) {
      const target = years[12][k];
      const r = compare({ cost, targets: { [k]: target }, fifth: 'min_ordinary' },
        x => x[k] >= target, cost, -1);
      for (const row of r.best) assert.equal(r.report(row).slack[k], row[k] - target);
    }
  }
  const budget = Math.min(...years.map(x => x.cost_year));
  const result = compare({ mode: 'M3', budget_year: budget, fifth: 'b' }, x => x.cost_year <= budget, 'net_year', 1);
  assert.equal(result.report(result.best[0]).remaining, 0);
  assert.equal(run({ mode: 'M3', domain, scenario, budget_year: budget - 1 }).metadata.status, 'infeasible');
});

test('Grelha independente de 18 pontos e todos os empates sem desempate antecipado', () => {
  const q = { domain: { b: axis(20100000, 20200000, 100000), a: axis(0, 200000, 100000),
    t: axis(0, 200000, 100000) }, targets: { net_month: 18800000 },
    scenario: { contract: 'new', pn_bp: 7500 } };
  const cases = [];
  for (const b of [20100000, 20200000]) for (const a of [0, 100000, 200000])
    for (const t of [0, 100000, 200000]) {
      const r = annual.calculate({ b, a, t }, q.scenario);
      if (r.net_month >= 18800000) cases.push(r);
    }
  assert.equal(cases.length, 17);
  for (const fifth of [null, 'b']) {
    const r = run(fifth ? { ...q, fifth } : q);
    assert.equal(r.metadata.evaluations, 18);
    assert.deepEqual(keys(r.rows), keys(cases));
    assert.deepEqual(keys(r.frontier), keys(nondominated(cases, fifth)));
    assert.equal(r.frontier.length, fifth ? 17 : 9);
    assert.equal(r.best.length, 3);
    assert.equal(r.metadata.certified, false);
  }
  assert.equal(run({ ...q, cost: 'cost_year' }).best.length, 2);
  assert.equal(run({ ...q, mode: 'M1', fixed_gross: 20400000 }).best.length, 2);
  assert.equal(run({ ...q, mode: 'M3', budget_year: 290000000 }).best.length, 3);
});

test('Dominância estrita, vectores iguais, duplicados e ordem arbitrária', () => {
  const rows = Array.from({ length: 90 }, (_, i) => ({ net_month: i % 5, cost_month: i % 7,
    net_year: i % 3, cost_year: i % 11, b: i, a: i, t: 0 }));
  rows.push(rows[0], { ...rows[0], b: 100 });
  for (const order of [rows, [...rows].reverse(), [...rows].sort((a, b) => a.cost_month - b.cost_month)])
    for (const fifth of [undefined, 'b'])
      assert.deepEqual(keys(opt.pareto(order, fifth)), keys(nondominated(order, fifth)));
  assert.equal(opt.pareto([rows[0], rows[0], rows.at(-1)]).length, 3);
  assert.equal(opt.pareto([]).length, 0);
});

test('Quebra de líquido por arredondamento, alvo por excesso e referência dominada', () => {
  const domain = { ...point(20000000), b: axis(20000000, 20000001) };
  const r = run({ domain, targets: { net_month: 18695999 }, reference: { b: 20000001 } });
  assert.equal(r.best[0].b, 20000000);
  assert.equal(r.report(r.best[0]).slack.net_month, 1);
  assert.equal(r.referenceReport.dominated, true);
  assert.equal(r.report(r.best[0]).deltas.a.percent, null);
  assert.equal(r.report(r.best[0]).deltas.b.absolute, -1);
  assert.equal(run({ domain }).referenceReport.dominated, false);
  assert.equal(run({ domain, targets: { net_month: 18696001 } }).metadata.status, 'infeasible');
  const low = run({ mode: 'M1', fixed_gross: 15000000, domain: {
    b: axis(10000000, 15000000, 5000000), a: axis(0, 2500000, 2500000), t: axis(0, 2500000, 2500000) } });
  assert.equal(low.best.length, 2);
  assert.notEqual(low.best[0].net_year, low.best[1].net_year);
});

test('Âncoras, extremos, grelha vazia, união refinada e cobertura certificada', () => {
  const domain = { ...point(20000000), b: { min: 20000000, max: 20000010, anchor: 20000002, step: 5 } };
  const grid = run({ domain });
  assert.deepEqual(Array.from(grid.rows, x => x.b), [20000000, 20000002, 20000007, 20000010]);
  const refined = run({ domain, refine: { step: 1, centres: 8, radius: 10 } });
  assert.equal(refined.metadata.coverage, 'sample');
  assert.equal(refined.rows.length, 11);
  assert.equal(new Set(keys(refined.rows)).size, 11);
  assert.ok(keys(grid.rows).every(k => keys(refined.rows).includes(k)));
  const miss = { mode: 'M1', fixed_gross: 20000001, domain };
  assert.equal(run(miss).metadata.status, 'none_observed');
  assert.equal(run({ ...miss, domain: { ...domain, b: axis(20000000, 20000010) } }).metadata.status, 'optimal');
  assert.equal(run({ ...miss, fixed_gross: 20000002 }).metadata.evaluations, 1);
  assert.equal(run({ domain: point(20000000) }).metadata.certified, true);
});

test('Direitos, base exacta, piso mensal sem gratificações e garantias simultâneas', () => {
  const reference = { b: 20000000, a: 20, t: 10, o: 100 };
  const rights = { ...reference, min_gross_year: 260001560, min_f: 10000000, min_n: 10000000 };
  const scenario = { contract: 'existing', rights, o: 100 };
  const q = { scenario, reference, contract_schedule_confirmed: true, domain: point(20000000, 20, 10), preserve: 'exact' };
  assert.equal(run(q).rows.length, 1);
  assert.throws(() => run({ ...q, domain: point(20000001, 20, 10) }));
  assert.throws(() => run({ ...q, preserve: 'floor', domain: point(19999999, 20, 10) }));
  assert.throws(() => run({ ...q, domain: point(20000000, 19, 11) }));
  const confirmed = { ...scenario, rights: { ...rights, restructure_confirmed: true } };
  assert.equal(run({ ...q, scenario: confirmed, domain: point(20000000, 19, 11) }).rows.length, 1);
  assert.equal(run({ ...q, scenario: confirmed, domain: point(20000000, 19, 10) }).rows.length, 0);
  assert.equal(run({ ...q, scenario: { ...scenario, rights: { ...rights, min_n: 10000001 } } }).rows.length, 0);
  const noJuly = { contract: 'new', meal_calendar: [1,2,3,4,5,6,8,9,10,11,12] };
  assert.equal(run({ scenario: noJuly, domain: point(9999999, 100) }).rows.length, 0);
  const input = { scenario: noJuly, domain: point(10000000, 100) };
  const r = run(input).best[0];
  assert.ok(r.min_ordinary < r.min_effective);
  assert.equal(run({ ...input, targets: { min_ordinary: r.min_ordinary + 1, min_effective: r.min_effective } }).rows.length, 0);
});

test('Limites de memória, trabalho, comparações e cancelamento devolvem prefixos exactos', () => {
  const domain = { ...point(20000000), b: axis(20000000, 20000100) };
  for (const stop of ['visits', 'evaluations', 'comparisons']) {
    const r = run({ domain, limits: { [stop]: 4 } });
    assert.equal(r.metadata.stop, stop);
    assert.equal(r.metadata.coverage, 'partial');
    assert.equal(r.metadata.certified, false);
    assert.deepEqual(keys(r.frontier), keys(nondominated(r.rows)));
    assert.deepEqual(keys(r.rows), keys(run({ domain, limits: { [stop]: 4 } }).rows));
  }
  const iter = opt.search({ ...basic, domain });
  assert.equal(iter.next().value.evaluations, 0);
  assert.equal(iter.next().value.evaluations, 32);
  const cancelled = iter.next(true).value;
  assert.equal(cancelled.metadata.stop, 'cancelled');
  assert.equal(cancelled.rows.length, 32);
  const huge = run({ domain: { b: axis(10000000, 100000000000), a: axis(0, 4300000),
    t: axis(0, 4300000) }, limits: { evaluations: 2 } });
  assert.equal(huge.metadata.estimate, String(99990000001n * 4300001n ** 2n));
  assert.equal(huge.metadata.evaluations, 2);
  const partial = run({ domain: { ...domain, b: axis(20000000, 20000100, 100) },
    refine: { radius: 50, step: 1 }, limits: { evaluations: 3 } });
  assert.equal(partial.metadata.initialComplete, true);
  assert.equal(partial.metadata.coverage, 'partial');
  assert.equal(partial.rows.length, 3);
});

test('Recusar domínio ambíguo, histórico, perfis alternativos ou limites inválidos', () => {
  for (const patch of [{ mode: 'M4' }, { targets: {} }, { targets: { net_year: -1 } },
    { targets: { net_month: 0.5 } }, { cost: 'net_year' }, { mode: 'M3' }, { mode: 'M1' },
    { confirmed: false }, { minimum_pay: 1 }, { fifth: 'a' }, { reference: null },
    { domain: point(20000000, 4300001) }, { domain: point(0.01) }, { domain: { ...point(1), b: axis(1, 2, 0) } },
    { scenario: { contract: 'new', profile: 'R2_EMPIRICAL' } }, { scenario: { contract: 'existing' } },
    { scenario: { contract: 'new', exceptional: true } }, { scenario: { contract: 'new', pf_bp: 10001 } },
    { scenario: { contract: 'new', prior_a: 0 } }, { limits: { evaluations: 50001 } }, { refine: { step: 0 } }])
    assert.throws(() => run(patch));
});

test('Estimativa prévia idêntica à grelha efectiva, sem autorizar a execução', () => {
  const q = { ...basic, confirmed: false, domain: {
    b: axis(10000000, 30000000, 100000), a: axis(0, 4300000, 100000), t: axis(0, 4300000, 100000) } };
  assert.equal(opt.estimate(q).estimate, '389136');
  assert.throws(() => opt.run(q));
  assert.equal(opt.estimate({ ...q, mode: 'M1', fixed_gross: 30000000 }).estimate, '1936');
  const preview = opt.estimate(basic);
  assert.equal(preview.estimate, String(opt.run(basic).metadata.visits));
  assert.equal(preview.complete, true);
});

test('Contrato existente exige confirmação autónoma do calendário e gratificações vigentes', () => {
  for (const [a, minGross, originalGross, alteredGross, proposedGross] of [
    [4300000, 311600000, 311600000, 307300000, 312500000],
    [4000000, 308000000, 308000000, 304000000, 309200000]
  ]) {
    const reference = { b: 20000000, a, t: 0, o: 0 };
    const meal_calendar = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    const proposal = { ...reference, b: 20400000 };
    const original = annual.calculate({ b: reference.b, a, t: 0 });
    const recalculated = annual.calculate({ b: reference.b, a, t: 0 }, { meal_calendar });
    const simulated = annual.calculate({ b: proposal.b, a, t: 0 }, { meal_calendar });
    assert.deepEqual([original.g, recalculated.g, simulated.g], [originalGross, alteredGross, proposedGross]);
    if (a === 4300000)
      assert.deepEqual([original.month_rows[11].net, simulated.month_rows[11].net], [22887600, 19021900]);
    const q = { ...basic, mode: 'M1', fixed_gross: proposal.b + a, reference, domain: point(proposal.b, a),
      scenario: { contract: 'existing', meal_calendar, rights: { ...reference,
        min_gross_year: minGross, min_f: 10000000, min_n: 10000000, restructure_confirmed: false } } };
    for (const request of [q, { ...q, contract_schedule_confirmed: false }]) {
      assert.throws(() => opt.estimate(request), /calendário/);
      assert.throws(() => opt.run(request), /calendário/);
    }
  }
});

test('Base zero rejeitado mesmo com remuneração total suficiente e base inferior ao piso geral permitida', () => {
  const scenario = { contract: 'new', o: 10000000 };
  assert.throws(() => run({ scenario, domain: point(0) }), /estritamente positivo/);
  const result = run({ scenario: { ...scenario, o: 1 }, domain: point(9999999) });
  assert.equal(result.best[0].b, 9999999);
});
