// Verificação local opcional. O JSON de referência permanece fora do repositório.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const source = file => readFileSync(join(__dirname, '..', file), 'utf8');
const load = (path, name) => runInNewContext(source('math_core.js') + '\n' + source(path) + '\n' + name);
const irps = load('irps.js', 'irps2027');
const irt = load('payroll.js', 'payroll2026');
let checks = 0;
function equal(actual, expected, name) {
  for (const [key, value] of Object.entries(expected)) {
    assert.deepEqual(structuredClone(actual[key]), value, name + '.' + key);
    checks++;
  }
}

function check2027(name, expected) {
  const { b, a, t, o, f, n, d, p, prior_a, prior_t, status, profile } = expected;
  const input = { b, a, t, o, f, n, d, p, prior_a, prior_t, status, profile };
  if (name === 'social_partial') Object.assign(input, { excluded_p_fiscal: 400000, excluded_p_contrib: 500000 });
  if (name === 'holiday_exceed' || name.includes('_over_')) input.allow_exceptional = true;
  equal(irps.monthly(input), expected, name);
}

for (const [group, monthly, annual] of [[data.regression_v02.scenarios, 23, 22], [data.new_cases, 21, 16]]) {
  let singles = 0, lines = 0;
  for (const [name, row] of Object.entries(group)) {
    if (row.month_rows) {
      assert.equal(row.month_rows.length, 12);
      row.month_rows.forEach((item, index) => check2027(name + '/' + (index + 1), item));
      lines += row.month_rows.length;
    } else {
      check2027(name, row);
      singles++;
    }
  }
  assert.deepEqual([singles, lines], [monthly, annual * 12]);
  console.log(singles, 'casos IRPS e', lines, 'linhas mensais isoladas');
}
assert.equal(data.regression_v02.boundaries.length, 15);
data.regression_v02.boundaries.forEach((row, index) => check2027('limite' + index, row));

const cases = {
  normal_B200k: { b: 20000000 },
  first_limit: { b: 15463918 },
  first_limit_plus_cent: { b: 15463919 },
  both_bonus: { b: 25000000, a: 4300000, t: 4300000, f: 12500000, n: 12500000 },
  primavera_observed: { b: 20000150, profile: 'IRT2026_PRIMAVERA_OBS' },
  official_reference: { b: 20000150 }
};
assert.deepEqual(Object.keys(data.IRT2026).sort(), Object.keys(cases).sort());
for (const [name, input] of Object.entries(cases)) equal(irt.monthly(input), data.IRT2026[name], name);
assert.equal(data.IRT2026_boundaries.length, 10);
for (const [index, { x, tax_at, tax_right, fixed_next }] of data.IRT2026_boundaries.entries()) {
  equal(irt.monthly({ b: 0, f: x }), { raw_tax: tax_at }, 'limite IRT ' + index);
  equal(irt.monthly({ b: 0, f: x + 1 }), { raw_tax: tax_right }, 'direita IRT ' + index);
  assert.equal(irt.RULES.brackets[index + 1].fixed * 100, fixed_next);
}
console.log('15 fronteiras IRPS, 6 casos e 10 limites IRT.', checks, 'campos iguais.');
