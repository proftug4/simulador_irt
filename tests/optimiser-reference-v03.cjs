// Comparação local com os ficheiros originais exteriores ao repositório.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, dirname } = require('node:path');
const { runInNewContext } = require('node:vm');
const source = ['math_core', 'irps', 'annual', 'optimiser']
  .map(file => readFileSync(join(__dirname, '..', file + '.js'), 'utf8')).join('\n');
const [opt, annual, math] = runInNewContext(source + '\n[optimiser2027,annual2027,mathCore]');
const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const baseline = JSON.parse(readFileSync(join(dirname(process.argv[2]), 'baseline-pareto-v02.json'), 'utf8'));
let fields = 0;
function check(actual, expected, label) {
  if (expected !== null && typeof expected === 'object') {
    for (const [k, v] of Object.entries(expected)) check(actual[k], v, label + '.' + k);
  } else {
    assert.equal(actual, expected, label);
    fields++;
  }
}
const key = row => [row.b, row.a, row.t, row.o].join(',');
function compare(rows, expected, label, report) {
  const index = new Map(rows.map(row => [key(row), row]));
  assert.equal(index.size, rows.length);
  assert.equal(rows.length, expected.length);
  for (const item of expected) {
    const id = key(item.values || item);
    const row = index.get(id);
    assert.ok(row, label + ' ' + id);
    check(report ? report(row) : row, item, label);
    index.delete(id);
  }
  assert.equal(index.size, 0);
}

const aliases = { base: 'b', meal: 'a', transport: 't', other: 'o', vacation: 'f', christmas: 'n' };
for (const [group, expected] of Object.entries(data.legacy_pareto)) {
  const original = baseline[group].pareto || baseline[group].results;
  const rows = [];
  for (const [i, rec] of original.entries()) {
    const [b, a, t, o] = ['base', 'meal', 'transport', 'other'].map(k => math.cents(rec[k]));
    const row = opt.summary(annual.calculate({ b, a, t }, { o }));
    rows.push(row);
    for (const [name, value] of Object.entries(expected.values[i])) {
      const field = aliases[name] || name;
      check(row[field], value, name);
      const delta = rec.delta_vs_reference[name];
      const cents = delta.startsWith('-') ? -math.cents(delta.slice(1)) : math.cents(delta);
      check(row[field] - rows[0][field], cents, 'delta ' + name);
    }
  }
  assert.equal(rows.length, expected.evaluated);
  assert.equal(opt.pareto(rows).length, expected.pareto_count);
  console.log(group, rows.length, expected.pareto_count);
}

const { small_complete: small, refinement_pilot: pilot, existing_example: existing } = data.search;
const axis = (min, max = min) => ({ min, max });
const q = { mode: 'M2', confirmed: true, scenario: { contract: 'new', pn_bp: 7500 },
  domain: { b: axis(20100000, 20200000), a: axis(0, 200000), t: axis(0, 200000) },
  targets: { net_month: 18800000 }, reference: { b: small.all_rows[0].b, a: small.all_rows[0].a, t: small.all_rows[0].t } };
const four = opt.run(q);
const five = opt.run({ ...q, fifth: 'b' });
compare(four.rows, small.all_rows, 'admissíveis');
compare(four.frontier, small.pareto4, '4D');
compare(five.frontier, small.pareto5, '5D');
compare(four.rows, small.reports4, 'relatório 4D', four.report);
compare(five.rows, small.reports5, 'relatório 5D', five.report);
compare(four.best, small.M2_month, 'M2 mês');
compare(opt.run({ ...q, cost: 'cost_year' }).best, small.M2_annual, 'M2 ano');
compare(opt.run({ ...q, mode: 'M1', fixed_gross: 20400000 }).best, small.M1, 'M1');
compare(opt.run({ ...q, mode: 'M3', budget_year: 290000000 }).best, small.M3, 'M3');
console.log('Grelha pequena', four.rows.length, four.frontier.length, five.frontier.length);

const reference = { b: 20500000, a: 3200000, t: 3300000, o: 3000000 };
const rights = { ...reference, min_f: 10250000, min_n: 10250000, min_gross_year: 380500000,
  restructure_confirmed: true };
const revised = opt.run({ mode: 'M1', confirmed: true, fixed_gross: 30000000, preserve: 'exact', reference,
  contract_schedule_confirmed: true, scenario: { contract: 'existing', rights, o: 900000 },
  domain: { b: axis(reference.b), a: axis(4300000), t: axis(4300000) } });
check(revised.report(revised.best[0]), existing[1], 'reestruturação');
check({ ...revised.referenceReport, pareto: !revised.referenceReport.dominated },
existing[0], 'referência');

for (const [left, right] of [['T9_on', 'T9_out'], ['tie_month_highB', 'tie_month_lowB'],
  ['mixed_same_sum_a43', 'mixed_same_sum_t43']]) {
  const rows = [left, right].map(name => {
    const e = data.new_cases[name];
    const year = annual.calculate({ b: e.b, a: e.a, t: e.t }, {
      meal_calendar: e.meal_calendar, transport_calendar: e.transport_calendar,
      pn_bp: e.pn.numerator * 10000 / e.pn.denominator });
    check(year, e, name);
    return opt.summary(year);
  });
  if (!left.startsWith('mixed')) {
    assert.equal(opt.pareto(rows).length, 1);
    assert.equal(opt.pareto(rows)[0], rows[1]);
    assert.equal(opt.pareto(rows, 'b').length, 2);
  } else assert.notEqual(rows[0].net_year, rows[1].net_year);
}

const request = { mode: 'M1', fixed_gross: 30000000, confirmed: true, reference: { b: 30000000 },
  scenario: { contract: 'new', meal_calendar: [1,2,3,4,5,6,8,9,10,11,12], pn_bp: 7500 },
  domain: { b: axis(21400000, 30000000), a: axis(0, 4300000), t: axis(0, 4300000) }, refine: {} };
const started = performance.now();
const result = opt.run(request);
const millis = performance.now() - started;
const m = result.metadata;
check(m, { initialCount: pilot.initial_count, initialFrontier: pilot.initial_frontier_count,
  centres: pilot.centres, evaluations: pilot.visited, frontierCount: pilot.frontier_count,
  coverage: 'sample', certified: false, stop: null }, 'piloto');
check(m.reference, pilot.reference, 'referência piloto');
compare(result.initial.best, pilot.initial_best_M1, 'M1 inicial');
compare(result.best, pilot.refined_best_M1, 'M1 refinado');
compare(result.frontier, pilot.frontier, 'fronteira piloto');
compare(result.frontier, pilot.frontier_report, 'relatório piloto', result.report);
console.log({ fields, visits: m.visits, evaluations: m.evaluations, frontier: m.frontierCount,
  comparisons: m.comparisons, millis, peakRSSKiB: process.resourceUsage().maxRSS });
