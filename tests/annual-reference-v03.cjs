// Leitura local do original externo. Não copiar o pacote para a árvore pública.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const source = ['math_core.js', 'irps.js', 'annual.js']
  .map(file => readFileSync(join(__dirname, '..', file), 'utf8')).join('\n');
const annual = runInNewContext(source + '\nannual2027');
let lines = 0, monthlyFields = 0, summaryFields = 0;
function bp({ numerator, denominator }) {
  const value = numerator * 10000 / denominator;
  assert.ok(Number.isSafeInteger(value));
  return value;
}

for (const [group, count] of [[data.regression_v02.scenarios, 22], [data.new_cases, 16]]) {
  const scenarios = Object.entries(group).filter(([, row]) => Object.hasOwn(row, 'month_rows'));
  assert.equal(scenarios.length, count);
  for (const [name, expected] of scenarios) {
    const { b, a, t, o, meal_calendar, transport_calendar, pf, pn, f_month, n_month, profile, status } = expected;
    const actual = structuredClone(annual.calculate({ b, a, t }, {
      o, meal_calendar, transport_calendar, pf_bp: bp(pf), pn_bp: bp(pn), f_month, n_month, profile, status
    }));
    const { month_rows, ...summary } = expected;
    assert.equal(actual.month_rows.length, 12);
    assert.equal(month_rows.length, 12);
    for (const [key, value] of Object.entries(summary)) {
      assert.deepEqual(actual[key], value, name + '.' + key);
      summaryFields++;
    }
    month_rows.forEach((row, i) => {
      for (const [key, value] of Object.entries(row)) {
        assert.deepEqual(actual.month_rows[i][key], value, name + '/' + (i + 1) + '.' + key);
        monthlyFields++;
      }
      lines++;
    });
  }
  console.log(count, 'cenários anuais iguais');
}
assert.equal(lines, 456);
console.log({ lines, monthlyFields, summaryFields });
