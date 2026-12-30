const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const receipt = require('./fixtures/agt-service-withholding-2026.json');

const [rules2026, rules2027] = runInNewContext(
  ['math_core.js', 'payroll.js', 'irps.js', 'comparison.js'].map(file => readFileSync(join(__dirname, '..', file), 'utf8')).join('\n')
  + '\n[payroll2026, payroll2027];'
);
const boundaries = [150000, 500000, 1500000, 2500000, 20000000];

function oracle(input) {
  return JSON.parse(execFileSync('python3', [join(__dirname, 'reference_irps.py')], {
    input: JSON.stringify(input), encoding: 'utf8', maxBuffer: 28 * 1024 * 1024
  }));
}

function compare(input, result, expected) {
  for (const [key, value] of Object.entries(expected)) {
    const actual = key === 'bracketNumber' ? rules2027.brackets.indexOf(result.bracket) + 1 : result[key];
    assert.equal(actual, value, key + ' ' + JSON.stringify(input));
  }
}

test('IRPS — seis escalões, limites inclusivos e um cêntimo de cada lado', () => {
  const inputs = [{ base: 0 }, ...boundaries.flatMap(base => [-0.01, 0, 0.01].map(delta => ({ base: 0, vacation: base + delta })))];
  const expected = oracle({ monthly: inputs }).monthly;
  inputs.forEach((row, i) => compare(row, rules2027.calculate(row), expected[i]));
  assert.equal(rules2027.calculate({ base: 0, vacation: 150000.01 }).irps, 1);
});

test('IRPS — casos A e B, salário ordinário e valores de referência', () => {
  const a = rules2027.calculate({ base: 3053784.54 });
  assert.equal(a.workerInss, 91613.54);
  assert.equal(a.taxable, 2962171);
  assert.equal(a.irpsBeforeRounding, 581542.75);
  assert.equal(a.netBeforeFiscalRounding, 2380628.25);
  assert.equal(a.irps, 581543);
  assert.equal(a.net, 2380628);
  const b = rules2027.calculate({ base: 380000, meal: 45000, transport: 45000, other: 30000, deductions: 1200 });
  assert.equal(b.gross, 500000);
  assert.equal(b.inssBase, 500000);
  assert.equal(b.workerInss, 15000);
  assert.equal(b.taxable, 399000);
  assert.equal(b.irps, 39840);
  assert.equal(b.net, 443960);
  assert.equal(b.employerCost, 540000);
});

test('IRPS — 12 960 combinações salariais e variação isolada de componentes', () => {
  const combinations = [];
  for (const base of [0, 0.01, 150000, 500000, 1500000, 1000000000]) {
    for (const meal of [0, 42999.99, 43000, 43000.01, 95000]) {
      for (const transport of [0, 43000, 43000.01, 90000]) {
        for (const other of [0, 0.25, 90000]) {
          for (const [vacation, christmas] of [[0, 0], [base, 0], [0, base], [base, base], [0.01, 1], [620000, 330000]]) {
            for (const [family, familyLimit, socialBenefits, deductions] of [[0, 0, 0, 0], [5000, 2400, 300, 1200], [1600.05, 2400, 0, 1000000000]]) {
              for (const status of ['normal', 'retired']) {
                combinations.push({ base, meal, transport, other, vacation, christmas, family, familyLimit, socialBenefits, deductions, status });
              }
            }
          }
        }
      }
    }
  }
  assert.equal(combinations.length, 12960);
  const isolated = [...rules2027.fields].flatMap(key => [0, 1500, 43000.01, 500000.01].map(value => ({ base: 500000, [key]: value })));
  const scenarios = [...combinations, ...isolated, ...rules2027.exemptions.map(exemption => ({
    base: 500000, vacation: 600000, christmas: 400000, exemption
  }))];
  const expected = oracle({ monthly: scenarios }).monthly;
  scenarios.forEach((row, i) => compare(row, rules2027.calculate(row), expected[i]));
});

test('IRPS — subsídios autónomos, separação contributiva e limite individual', () => {
  const qualifies = rules2027.calculate({ base: 200000, vacation: 200000, christmas: 200000 });
  assert.equal(qualifies.autonomousBase, 400000);
  assert.equal(qualifies.inssBase, 400000);
  assert.equal(qualifies.irpsAutonomous, 40000);
  const crosses = rules2027.calculate({ base: 200000, vacation: 200000.01, christmas: 200000 });
  assert.equal(crosses.autonomousBase, 200000);
  assert.equal(crosses.inssBase, 400000);
  assert.equal(crosses.taxable, 388000.01);
  const family = rules2027.calculate({ base: 200000, family: 2500, familyLimit: 2400 });
  assert.equal(family.nonSubjectFamily, 2400);
  assert.equal(family.inssBase, 200000);
});

test('IRPS — o inverso escolhe o primeiro bruto por cêntimo, incluindo quedas locais', () => {
  const cases = [
    { inputs: {}, targets: [0, 0.01, 0.16, 15.44, 16.03, 29], limit: 3200 },
    { inputs: { meal: 43000.01, vacation: 16, christmas: 20, other: 140000, deductions: 0.18 },
      targets: [176900, 177520, 177540, 177545.03, 177550.11, 177560], limit: 10000 },
    ...boundaries.map(boundary => ({
      inputs: { other: Math.floor(boundary / 0.97), deductions: 0.21, christmas: 1.11 },
      targets: [0, 0.01, 1.02].map(delta => rules2027.calculate({
        base: 5, other: Math.floor(boundary / 0.97), deductions: 0.21, christmas: 1.11
      }).net + delta).map(value => Number(value.toFixed(2))),
      limit: 1000
    }))
  ];
  const references = oracle({ inverse: cases }).inverse;
  for (const [i, entry] of cases.entries()) {
    for (const [j, targetNet] of entry.targets.entries()) {
      const result = rules2027.solveInverse({ ...entry.inputs, targetNet });
      assert.ok(result.net >= targetNet);
      const expected = references[i][j];
      if (expected === null) assert.ok(result.base > entry.limit / 100);
      else assert.equal(result.base, expected, JSON.stringify({ ...entry.inputs, targetNet }));
    }
  }
  assert.throws(() => rules2027.solveInverse({ targetNet: 1000000000 }), /intervalo/);
});

test('Transição — mesma composição em 2026/2027 e retenção de serviços', () => {
  const input = { base: 380000, meal: 45000, transport: 45000, other: 30000, deductions: 1200, vacation: 10000, christmas: 20000 };
  const { comparison, irps, net, employerCost } = rules2027.calculate(input);
  const prior = rules2026.calculate({ ...input, other: 50000 });
  assert.equal(comparison.tax, prior.irt);
  assert.equal(comparison.taxDifference, irps - prior.irt);
  assert.equal(comparison.netDifference, Number((net - prior.net).toFixed(2)));
  assert.equal(comparison.employerCostDifference, employerCost - prior.employerCost);
  for (const [direction, amount] of [['gross', receipt.gross], ['net', receipt.net]]) {
    const legacy = rules2026.calculateService(direction, amount);
    const next = rules2027.service(direction, amount, 'no-accounting');
    assert.equal(next.gross, legacy.gross);
    assert.equal(next.withholding, legacy.irt);
    assert.equal(next.net, legacy.net);
    assert.equal(next.rate, receipt.irtRate);
    assert.match(next.nature, /liberatória/);
  }
  assert.match(rules2027.service('gross', 100, 'accounting').nature, /provisória/);
  assert.match(rules2027.service('gross', 100, 'nonresident').nature, /definitiva/);
});

test('IRPS — valores inválidos, nulo, extremo e representabilidade comparativa', () => {
  for (const value of [null, undefined, NaN, Infinity, -1, '100', 1.001, 1000000000.01]) {
    assert.throws(() => rules2027.calculate({ base: value }), /entre|decimais/);
    assert.throws(() => rules2027.solveInverse({ targetNet: value }), /entre|decimais/);
  }
  assert.throws(() => rules2027.calculate({ base: 0, christmas: null }), /entre/);
  assert.throws(() => rules2027.calculate({ base: 0, status: '__proto__' }), /contributiva/);
  assert.throws(() => rules2027.calculate({ base: 0, exemption: 'invalid' }), /Isenção/);
  assert.throws(() => rules2027.service('gross', 0, 'invalid'), /inválido/);
  assert.equal(rules2027.calculate({ base: 0 }).net, 0);
  assert.equal(rules2027.calculate({ base: 1000000000, other: 1000000000, christmas: 1000000000 }).comparison, null);
});
