const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
const modules = ['math_core.js', 'irps.js', 'annual.js'];
function load(files = modules, transform = source => source) {
  return runInNewContext(transform(files.map(read).join('\n')) + '\nannual2027');
}
const annual = load();
const all = Array.from({ length: 12 }, (_, i) => i + 1);
const except = m => all.filter(k => k !== m);

test('Exercício simples conferido à mão, isolado e com os dois motores históricos', () => {
  const full = load(['math_core.js', 'payroll.js', 'irps.js', 'comparison.js', 'annual.js']);
  const input = { b: 10000000 };
  const row = annual.calculate(input);
  assert.deepEqual(structuredClone(full.calculate(input)), structuredClone(row));
  assert.doesNotMatch(read('annual.js'), /payroll2026|payroll2027|document\.|window\.|localStorage/);
  assert.deepEqual([row.f, row.n, row.f_month, row.n_month], [5000000, 5000000, 7, 11]);
  assert.deepEqual([row.g, row.bi, row.ss, row.emp, row.irps, row.net, row.cost],
    [130000000, 125000000, 3750000, 10000000, 1000000, 125250000, 140000000]);
  assert.equal(row.net_month, 9700000);
  assert.equal(row.cost_month, 10800000);
  assert.match(row.notices[0], /R1/);
  assert.equal(row.comparison_only, true);
  assert.equal(row.hypothetical, false);
});

test('Quatro calendários, ausências distintas e mínimos de caixa e ordinário', () => {
  for (const meal of [all, except(7)]) for (const transport of [all, except(11)]) {
    const row = annual.calculate({ b: 10000000, a: 1000000, t: 2000000 },
      { meal_calendar: meal, transport_calendar: transport, pf_bp: 6500, pn_bp: 9000 });
    assert.equal(row.g, 120000000 + meal.length * 1000000 + transport.length * 2000000 + 15500000);
    assert.equal(row.min_ordinary, transport.length === 11 ? 10670000 : meal.length === 11 ? 11640000 : 12610000);
    assert.equal(row.min_excluding_bonus, 12610000);
    assert.equal(row.min_effective, 12610000);
    assert.equal(row.net_month, 12610000);
    assert.equal(row.mean_net.numerator * 12, row.net * row.mean_net.denominator);
    assert.equal(row.month_rows[6].a, meal.length === 11 ? 0 : 1000000);
    assert.equal(row.month_rows[10].t, transport.length === 11 ? 0 : 2000000);
  }
});

test('Calendários e percentagens fixos, coincidência, cêntimo e ausência sem gratificação', () => {
  const opts = { meal_calendar: except(2).reverse(), transport_calendar: [], f_month: 12, n_month: 12,
    pf_bp: 5000, pn_bp: 10000, o: 111 };
  const evaluate = annual.prepare(opts);
  opts.meal_calendar.length = 0;
  opts.pf_bp = 9000;
  opts.o = 0;
  const row = evaluate({ b: 10000001, a: 200000 });
  assert.equal(row.o, 111);
  assert.equal(row.min_excluding_bonus, row.month_rows[1].net);
  assert.equal(row.min_effective, row.min_excluding_bonus);
  assert.equal(row.month_rows[11].f, 5000001);
  assert.equal(row.month_rows[11].n, 10000001);
  assert.ok(Object.isFrozen(row.meal_calendar));
  assert.deepEqual([...row.meal_calendar], except(2));
  for (const key of ['o', 'pf_bp', 'n_month', 'meal_calendar', 'profile', 'status', 'rights'])
    assert.throws(() => evaluate({ b: 1, [key]: 1 }));
});

test('Limites A/T independentes e reinício de cada exercício', () => {
  const evaluate = annual.prepare({ contract: 'new', f_month: 1, n_month: 12 });
  for (const a of [4299999, 4300000, 4300001]) {
    const row = evaluate({ b: 22000000, a, t: 4300000 });
    assert.equal(row.ea, 12 * Math.min(a, 4300000));
    assert.equal(row.et, 51600000);
    assert.equal(row.comparison_only, a > 4300000);
    row.month_rows.forEach((m, i) => {
      assert.equal(m.fact_date, '2027-' + String(i + 1).padStart(2, '0') + '-01');
      assert.equal(m.prior_a, i * Math.min(a, 4300000));
      assert.equal(m.prior_t, i * 4300000);
    });
  }
  // Perfil sintético no contexto isolado para atingir o limite anual a meio do exercício.
  const reduced = load(modules, s => s.replace('mealYear: 51600000', 'mealYear: 4300001'));
  const row = reduced.calculate({ b: 10000000, a: 4300000, t: 4300000 });
  assert.deepEqual(Array.from(row.month_rows.slice(0, 3), m => m.ea), [4300000, 1, 0]);
  assert.equal(row.et, 51600000);
});

test('Transmissão de todas as políticas e identidades nos extremos', () => {
  for (const profile of ['R1', 'ALT_NATAL_SS', 'ALT_EXCESS_ONLY', 'R2_EMPIRICAL', 'ALT_SEPARATE_ROUND']) {
    for (const status of ['normal', 'retired']) for (const b of [0, 1, 100000000000]) {
      const row = annual.calculate({ b, a: b, t: b }, { o: b, pf_bp: 10000, pn_bp: 10000, status, profile });
      assert.equal(row.hypothetical, profile !== 'R1');
      for (const m of row.month_rows) {
        assert.equal(m.profile, profile);
        assert.equal(m.status, status);
        assert.equal(m.g - m.ss - m.irps, m.net);
        assert.equal(m.g + m.emp, m.cost);
        if (status === 'retired') assert.equal(m.ss, m.emp);
      }
      for (const key of ['g', 'bi', 'ss', 'emp', 'irps', 'net', 'cost', 'ea', 'et']) {
        assert.equal(row[key], row.month_rows.reduce((sum, m) => sum + m[key], 0));
        assert.ok(Number.isSafeInteger(row[key]));
      }
    }
  }
  const rounded = load(modules, s => s.replace("bonusRound: [1, 'half_up']", "bonusRound: [1, 'floor']"));
  assert.equal(rounded.calculate({ b: 10000001 }).f, 5000000);
  assert.equal(annual.calculate({ b: 10000001 }).f, 5000001);
});

test('Excepcional expresso e perfis alternativos reservados à simulação', () => {
  const input = { b: 25000000 };
  const options = { pn_bp: 10001, exceptional: true, contract: 'new' };
  const row = annual.calculate(input, options);
  const alternative = annual.calculate(input, { ...options, profile: 'ALT_EXCESS_ONLY' });
  assert.equal(row.month_rows[10].exceptional, true);
  assert.equal(row.month_rows[10].autonomous, 0);
  assert.equal(alternative.month_rows[10].autonomous, input.b);
  assert.ok(row.hypothetical && row.comparison_only);
  assert.match(row.notices.join(' '), /excepcional/);
  assert.ok(annual.calculate(input, { contract: 'new', profile: 'ALT_NATAL_SS' }).comparison_only);
  assert.throws(() => annual.calculate({ b: 100000000000 }, options));
});

test('Dados irregulares e parâmetros desconhecidos são recusados', () => {
  const input = { b: 10000000, a: 1, t: 1 };
  for (const calendar of [[], [1], [...all, 13], Array(12).fill(1), [...except(1), 0],
    [...except(1), 13], [...except(1), 1.1], [...except(1), '1'], null, '12', Array(11)]) {
    for (const name of ['meal_calendar', 'transport_calendar'])
      assert.throws(() => annual.calculate(input, { [name]: calendar }));
  }
  for (const key of ['pf_bp', 'pn_bp']) {
    for (const value of [4999, 5000.1, 10001, Infinity, NaN, true, '5000', null, undefined])
      assert.throws(() => annual.calculate(input, { [key]: value }));
  }
  for (const options of [null, [], new Date(), { status: 'unknown' }, { profile: '__proto__' },
    { f_month: 0 }, { n_month: 13 }, { n_month: 2.5 }, { prior_a: 1 }, { year: 2026 }, { d: 1 },
    { p: 0 }, { o: -1 }, { exceptional: 1 }, { months_worked: 10 }, { contract: 'other' }])
    assert.throws(() => annual.calculate(input, options));
  for (const value of [null, {}, { b: -1 }, { b: 1.1 }, { b: 0, a: 100000000001 }, { b: [1, 2] }])
    assert.throws(() => annual.calculate(value));
});

test('Direitos declarados, base protegida e pisos anuais antes e depois de reestruturação', () => {
  const rights = { b: 10000000, a: 100, t: 200, o: 300, min_f: 5000000, min_n: 5000000,
    min_gross_year: 130007200 };
  const options = { contract: 'existing', o: 300, rights };
  const input = { b: 10000000, a: 100, t: 200 };
  assert.equal(annual.calculate(input, options).g, rights.min_gross_year);
  assert.throws(() => annual.calculate(input, { contract: 'existing' }));
  assert.throws(() => annual.calculate(input, { ...options, meal_calendar: except(1) }), /anual/);
  assert.throws(() => annual.calculate({ ...input, b: 11000000, a: 0 }, options), /protegidas/);
  const revised = { ...options, rights: { ...rights, restructure_confirmed: true } };
  assert.doesNotThrow(() => annual.calculate({ ...input, a: 0, t: 300 }, revised));
  assert.throws(() => annual.calculate({ ...input, b: 9999999, t: 500 }, revised), /protegidas/);
  for (const key of ['min_f', 'min_n', 'min_gross_year']) {
    assert.throws(() => annual.calculate(input, { ...options, rights: { ...rights, [key]: rights[key] + 1 } }));
  }
});

test('O máximo regular é independente do limiar fiscal autónomo', () => {
  const below = load(modules, s => s.replace('bonusThreshold: 10000', 'bonusThreshold: 7500'));
  const row = below.calculate({ b: 20000000 }, { pf_bp: 9000 });
  assert.equal(row.exceptional, false);
  assert.equal(row.month_rows[6].autonomous, 0);
  const above = load(modules, s => s.replace('bonusThreshold: 10000', 'bonusThreshold: 12500'));
  assert.throws(() => above.calculate({ b: 20000000 }, { pf_bp: 10001 }));
});
