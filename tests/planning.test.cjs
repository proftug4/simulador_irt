const { test } = require('node:test');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const scripts = ['math_core', 'irps', 'annual', 'optimiser']
  .map(file => readFileSync(join(__dirname, '..', file + '.js'), 'utf8')).join('\n');
const [opt, annual] = runInNewContext(scripts + '\n[optimiser2027,annual2027]');
const axis = (min, max = min) => ({ min, max, step: 1 });
const ref = { b: 20000000, a: 100000, t: 100000, o: 4 };
const rights = { ...ref, min_f: 10000000, min_n: 10000000, min_gross_year: 262400048,
  min_o: 1, restructure_confirmed: true, transfer_confirmed: true };
const existing = { mode: 'M2', confirmed: true, contract_schedule_confirmed: true, reference: ref,
  targets: { net_month: 1 }, scenario: { contract: 'existing', rights, o: ref.o } };
const domain = { b: axis(ref.b, ref.b + 2), a: axis(ref.a, ref.a + 2),
  t: axis(ref.t, ref.t + 2), o: axis(1, 4) };
const eleven = Array.from({ length: 11 }, (_, i) => i + 1);
const keys = rows => Array.from(rows, r => [r.b, r.a, r.t, r.o].join('/')).sort();
const dominates = (x, y) => {
  const d = [x.net_month - y.net_month, x.net_year - y.net_year, y.cost_month - x.cost_month, y.cost_year - x.cost_year];
  return d.every(v => v >= 0) && d.some(v => v > 0);
};

test('Enumeração independente B/A/T/O, garantias, empates e fronteira nos três modos', () => {
  for (const meal_calendar of [eleven, [...eleven, 12]]) {
    const scenario = { ...existing.scenario, meal_calendar, rights: { ...rights, min_gross_year: 261000000 + 100000 * meal_calendar.length + 200048 } };
    const all = [];
    for (let b = ref.b; b <= ref.b + 2; b++) for (let a = ref.a; a <= ref.a + 2; a++)
      for (let t = ref.t; t <= ref.t + 2; t++) for (let o = 1; o <= 4; o++) {
        if ((a - ref.a) * meal_calendar.length + 12 * (t - ref.t) < 12 * (ref.o - o)) continue;
        const y = annual.calculate({ b, a, t }, { meal_calendar, o });
        if (y.g >= scenario.rights.min_gross_year) all.push(y);
      }
    for (const patch of [{ mode: 'M1', fixed_gross: 20200005 }, { mode: 'M2' },
      { mode: 'M2', cost: 'cost_year' }, { mode: 'M3', budget_year: 290000000 }]) {
      const q = { ...existing, domain, scenario, ...patch };
      const result = opt.run(q);
      const rows = all.filter(y => patch.mode === 'M1' ? y.normal.g === patch.fixed_gross :
        patch.mode === 'M3' ? y.cost_year <= patch.budget_year : true);
      const score = y => patch.mode === 'M1' ? y.net_month : patch.mode === 'M2' ? -y[patch.cost ?? 'cost_month'] : y.net_year;
      const value = Math.max(...rows.map(score));
      assert.ok(rows.length);
      assert.deepEqual(keys(result.rows), keys(rows));
      assert.deepEqual(keys(result.best), keys(rows.filter(y => score(y) === value)));
      assert.deepEqual(keys(result.frontier), keys(rows.filter(y => !rows.some(x => dominates(x, y)))));
      assert.equal(result.metadata.certified, true);
      assert.equal(Number(opt.estimate(q).estimate), result.metadata.visits);
      if (patch.mode === 'M2' && meal_calendar.length === 12) {
        assert.ok(new Set(result.best.map(y => y.o)).size > 1);
        assert.ok(result.rows.some(y => y.o === 1));
        assert.ok(result.rows.some(y => y.o === 4));
      }
    }
  }
});

test('Autorizações distintas, protecção de O e das rubricas originais', () => {
  const q = { ...existing, domain };
  for (const bad of [{ transfer_confirmed: false }, { transfer_confirmed: 'true' },
    { restructure_confirmed: false }, { min_o: -1 }, { min_o: 5 }, { min_o: 0.01 }]) {
    const scenario = { ...q.scenario, rights: { ...rights, ...bad } };
    assert.throws(() => opt.run({ ...q, scenario }));
  }
  const { transfer_confirmed, ...unconfirmed } = rights;
  assert.throws(() => opt.run({ ...q, scenario: { ...q.scenario, rights: unconfirmed } }));
  for (const d of [{ o: axis(0, 4) }, { o: axis(1, 5) }, { a: axis(0) }, { t: axis(0) }, { b: axis(1) }])
    assert.equal(opt.preflight({ ...q, domain: { ...domain, ...d } }).status, 'invalid_input');
  assert.throws(() => opt.run({ ...q, scenario: { contract: 'new' } }));
  assert.throws(() => opt.run({ ...q, contract_schedule_confirmed: false }));
  assert.throws(() => opt.run({ ...q, confirmed: false }));
  const scenario = { ...q.scenario, meal_calendar: eleven, o: 3 };
  assert.throws(() => annual.calculate({ b: ref.b + 100000, a: ref.a + 1, t: ref.t }, scenario), /repor/);
  assert.throws(() => annual.prepare({ ...scenario, o: 0 }), /intervalo/);
  assert.throws(() => annual.prepare({ ...scenario, o: 5 }), /intervalo/);
});

test('Diagnóstico distingue intervalos inválidos, impossibilidade demonstrada e avisos de margem', () => {
  const q = { ...existing, domain };
  for (const patch of [{ mode: 'M1', fixed_gross: 20200003 }, { mode: 'M1', fixed_gross: 20300000 },
    { mode: 'M3', budget_year: 262400047 }, { targets: { net_month: 21000000 } },
    { targets: { net_year: 300000000 } }, { targets: { min_effective: 30000000 } },
    { targets: { min_ordinary: 30000000 } }, { minimum_pay: 30000000 },
    ...[{ min_n: 11000000 }, { min_f: 11000000 }, { min_gross_year: 300000000 }].map(change =>
      ({ scenario: { ...q.scenario, rights: { ...rights, ...change } } }))]) {
    const input = { ...q, ...patch };
    assert.equal(opt.preflight(input).status, 'infeasibility_proven');
    assert.equal(opt.run(input).metadata.status, 'infeasible');
  }
  for (const extra of [0, 2]) {
    const input = { ...q, domain: { ...domain, a: axis(ref.a, ref.a + extra), t: axis(ref.t) },
      scenario: { ...q.scenario, meal_calendar: eleven, rights: { ...rights, min_gross_year: 262300048 } } };
    assert.equal(opt.preflight(input).status, 'warning');
    assert.equal(opt.preflight(input).transferCapacity, Math.floor(extra * 11 / 12));
    assert.ok(opt.run(input).rows.some(y => y.o === ref.o));
  }
  assert.equal(opt.preflight({ ...q, preserve: 'exact' }).status, 'invalid_input');
  assert.equal(opt.preflight({ ...q, domain: { ...domain, a: axis(0, 4300001) } }).status, 'invalid_input');
  const tiny = { ...q, limits: { evaluations: 1 } };
  assert.equal(opt.preflight(tiny).status, 'warning');
  assert.equal(opt.run(tiny).metadata.coverage, 'partial');
});

test('Sugestões editáveis e deterministas encontram propostas em nova contratação e transferência', () => {
  const base = { confirmed: true, scenario: { contract: 'new' }, reference: { b: 30000000 } };
  const source = { b: 20500000, a: 3200000, t: 3300000, o: 3000000 };
  const change = { ...existing, reference: source, scenario: { contract: 'existing', o: source.o,
    rights: { ...rights, ...source, min_o: 900000, min_f: 10250000, min_n: 10250000, min_gross_year: 380500000 } },
    mode: 'M1', preserve: 'exact', fixed_gross: 30000000 };
  for (const input of [
    ...[100000, 250000, 500000, 1000000].map(v => ({ ...base, mode: 'M2', targets: { net_month: v * 100 } })),
    { ...base, mode: 'M1', fixed_gross: 30000000 }, { ...base, mode: 'M3', budget_year: 420000000 }, change
  ]) {
    const start = performance.now();
    const suggestion = opt.suggest(input);
    assert.deepEqual(suggestion, opt.suggest(input));
    const { request, diagnostic } = suggestion;
    assert.ok(request, JSON.stringify(suggestion));
    const result = opt.run(request);
    const m = result.metadata;
    assert.equal(m.estimate, diagnostic.estimate);
    assert.equal(m.stop, null);
    assert.ok(m.evaluations < m.budget.evaluations && result.best.length);
    assert.equal(m.certified, false);
    if (input === change) {
      assert.ok(result.rows.some(y => y.o === 900000));
      assert.ok(result.rows.some(y => y.o === 3000000));
      assert.ok(result.rows.some(y => y.o > 900000 && y.o < 3000000));
    }
    console.log(input.mode, input.targets?.net_month ?? input.fixed_gross ?? input.budget_year,
      m.estimate, m.evaluations, m.feasible, m.frontierCount, result.best[0][m.objective],
      Math.round(performance.now() - start), process.resourceUsage().maxRSS);
  }
});

test('Uma margem A/T já incluída no mínimo pode repor O no bruto fixo', () => {
  const q = { ...existing, domain: { ...domain, a: axis(ref.a + 2), b: axis(ref.b) },
    mode: 'M1', fixed_gross: 20200004 };
  assert.equal(opt.preflight(q).minGross, q.fixed_gross);
  assert.equal(opt.preflight(q).status, 'ok');
  assert.ok(opt.run(q).best.length);
  const suggested = opt.suggest({ ...existing, mode: 'M1', preserve: 'exact', fixed_gross: 20200005 });
  assert.ok(opt.run(suggested.request).best.length);
});

test('A reposição anual em onze meses pode deixar uma perda ordinária em Dezembro', () => {
  const source = { ...ref, o: 1200000 };
  const scenario = { contract: 'existing', o: source.o, meal_calendar: eleven,
    rights: { ...rights, ...source, min_o: 100000, min_gross_year: 276700000 } };
  const q = { ...existing, scenario, reference: source, domain: { b: axis(ref.b),
    a: axis(ref.a + 1200000), t: axis(ref.t), o: { min: 100000, max: source.o, step: 1100000 } } };
  const result = opt.run(q);
  const row = result.rows.find(r => r.o === 100000);
  assert.ok(row);
  const impact = result.report(row).transfer;
  assert.equal(impact.amount, 1100000);
  assert.ok(impact.ordinaryDeltas[11] < 0 && impact.lossMonths.includes(12));
  assert.ok(opt.run({ ...q, targets: { min_ordinary: row.min_ordinary + 1 } }).rows.every(y => y.o !== row.o));
});

test('Perfis, mínimo e calendário declarados mantêm-se nas sugestões', () => {
  const input = { mode: 'M2', scenario: { contract: 'new', meal_calendar: eleven,
    pf_bp: 7500, pn_bp: 9000, status: 'retired' }, reference: { b: 25000000 },
    targets: { min_ordinary: 25000000 }, confirmed: true };
  const s = opt.suggest(input, 15000000);
  assert.equal(s.request.domain.b.min, 15000000);
  assert.deepEqual(s.request.scenario, input.scenario);
  assert.ok(s.probes.length);
  assert.equal(opt.suggest({ ...input, scenario: { ...input.scenario, profile: 'ALT_EXCESS_ONLY' } }).status, 'invalid_input');
  assert.equal(opt.suggest(input, 0).status, 'invalid_input');
  assert.equal(opt.suggest({ ...input, domain }).status, 'invalid_input');
});
