const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = ['math_core.js', 'payroll.js'].map(file => readFileSync(join(__dirname, '..', file), 'utf8')).join('\n');
const engine = runInNewContext(source + '\npayroll2026;');
const limits = [150000, 200000, 300000, 500000, 1000000, 1500000, 2000000, 2500000, 5000000, 10000000];

function oracle(input) {
  const result = execFileSync('python3', [join(__dirname, 'reference.py')], {
    input: JSON.stringify(input), encoding: 'utf8', maxBuffer: 24 * 1024 * 1024
  });
  return JSON.parse(result);
}

function checkPayroll(input, expected) {
  const row = engine.calculate(input);
  for (const [key, value] of Object.entries(expected)) {
    const actual = key === 'bracket' ? engine.RULES.brackets.indexOf(row.bracket) + 1 : row[key];
    assert.equal(actual, value, key + ' ' + JSON.stringify(input));
  }
}

test('Anexo I completo, limites ±0,01 e saltos de IRT', () => {
  // Férias isolam a matéria tributável sem incidência de INSS.
  const inputs = [{}, ...limits.flatMap(limit => [-1, -0.01, 0, 0.01, 1]
    .map(delta => ({ vacation: limit + delta })))];
  const reference = oracle({ payroll: inputs }).payroll;
  inputs.forEach((input, index) => checkPayroll(input, reference[index]));
  assert.equal(engine.calculate({ vacation: 150000 }).irt, 0);
  assert.equal(engine.calculate({ vacation: 150000.01 }).irt, 12501);
  assert.equal(engine.calculate({ vacation: 200000 }).irt, 20500);
  assert.equal(engine.calculate({ vacation: 200000.01 }).irt, 31251);
  const fraction = { base: 0.19, family: 0.01, vacation: 149999.82 };
  checkPayroll(fraction, oracle({ payroll: [fraction] }).payroll[0]);
  assert.equal(engine.calculate(fraction).taxable, 150000.0005);
  assert.equal(engine.calculate(fraction).irt, 12501);
});

test('Incidência isolada dos componentes, INSS a meio cêntimo e limite do abono', () => {
  const componentValues = [0.01, 0.25, 10000, 25000.01, 29999.99, 30000, 30000.01, 60000];
  const inputs = ['meal', 'transport', 'other', 'vacation', 'family', 'deductions'].flatMap(key =>
    componentValues.map(amount => ({ base: 500000.05, [key]: amount })));
  inputs.push({ base: 0.5 }, { base: 0.25 }, { base: 0.25, status: 'retired' },
    { family: 0.06, base: 0.03 }, { meal: 30000, transport: 30000, status: 'retired' },
    { base: 0, deductions: 1000 });
  const reference = oracle({ payroll: inputs }).payroll;
  inputs.forEach((input, index) => checkPayroll(input, reference[index]));
});

test('28 800 combinações determinísticas e extremos, com todos os valores intermédios', () => {
  const inputs = [];
  for (const base of [0, 0.25, 149999.99, 150000, 154640, 200001, 299999.95, 483050, 1000000, 1000000000]) {
    for (const meal of [0, 29000.01, 30000, 30000.01, 100000]) {
      for (const transport of [0, 30000, 30000.01, 100000]) {
        for (const other of [0, 181.25, 90000, 5000000]) {
          for (const [vacation, family] of [[0, 0], [0.01, 1], [0, 90000], [40000, 0], [40000, 20000], [130000, 130000]]) {
            for (const deductions of [0, 1000.75, 1000000000]) {
              for (const status of ['normal', 'retired']) {
                inputs.push({ base, meal, transport, other, vacation, family, deductions, status });
              }
            }
          }
        }
      }
    }
  }
  const reference = oracle({ payroll: inputs }).payroll;
  assert.equal(inputs.length, 28800);
  inputs.forEach((input, index) => checkPayroll(input, reference[index]));
});

test('Proposta mínima por enumeração, múltiplas soluções e alvos fraccionários', () => {
  const cases = [
    { inputs: {}, targets: [0, 0.01, 1, 137499.97, 137562.49, 140000, 149999.98, 150000, 150000.01, 168749, 175000, 179500, 179500.01], upper: 240000 },
    { inputs: { status: 'retired', meal: 70000.01, transport: 30000, other: 50000.75, deductions: 100.10 },
      targets: [0, 140000, 209900, 220999.11, 245000, 260678.47, 299999.99, 400000], upper: 440000 },
    ...limits.slice(2).map((limit, index) => ({
      inputs: { other: Math.floor(limit / 0.97) - 200, status: 'normal' },
      targets: [250750, 412750, 812750, 1207750, 1597750, 1982750, 3882750, 7657750]
        .slice(index, index + 1).flatMap(value => [value - 0.01, value, value + 0.01]),
      upper: 500
    }))
  ];
  const reference = oracle({ inverse: cases }).inverse;
  cases.forEach(({ inputs, targets, upper }, index) => {
    targets.forEach((targetNet, i) => {
      const result = engine.solveInverse({ ...inputs, targetNet });
      if (reference[index][i] !== null) assert.equal(result.base, reference[index][i], JSON.stringify({ inputs, targetNet }));
      else assert.ok(result.base > upper);
      assert.ok(result.net >= targetNet);
    });
  });
  assert.equal(engine.solveInverse({ targetNet: 140000 }).base, 144330);
  assert.equal(engine.calculate({ base: 141817 }).net, 137562.49);
  assert.equal(engine.calculate({ base: 154717 }).net, 137562.49);
  assert.equal(engine.solveInverse({ targetNet: 137562.49 }).base, 141817);
  assert.equal(engine.solveInverse({ targetNet: 0.01 }).net, 0.97);
  assert.equal(engine.solveInverse({ targetNet: 10, meal: 100 }).base, 0);
  assert.throws(() => engine.solveInverse({ targetNet: 1000000000 }), /Nenhuma proposta/);
});

test('Proposta atravessa a descida local criada pelo arredondamento do IRT', () => {
  assert.equal(engine.calculate({ base: 154645 }).net, 137504.65);
  assert.equal(engine.calculate({ base: 154646 }).net, 137504.62);
  assert.equal(engine.solveInverse({ other: 154640, targetNet: 137504.65 }).base, 5);
  // A componente fixa começa no 2.º escalão, eliminando a solução no escalão isento.
  assert.equal(engine.solveInverse({ other: 154640, deductions: 10, targetNet: 137494.65 }).base, 5);
});

test('Serviços nos dois sentidos, cêntimos e minimização por enumeração', () => {
  const amounts = Array.from({ length: 10001 }, (_, i) => i / 100);
  const smallAmounts = amounts.length;
  amounts.push(...Array.from({ length: 301 }, (_, i) => (49999800 + i) / 100), 1000000000);
  const reference = oracle({ service: amounts }).service;
  const first = new Map();
  for (const [index, row] of reference.entries()) {
    if (index < smallAmounts && !first.has(row.net)) first.set(row.net, row.gross);
    const actual = engine.calculateService('gross', row.gross);
    for (const key of ['gross', 'net', 'irt']) assert.equal(actual[key], row[key], key + ' ' + row.gross);
  }
  for (const [target, gross] of first) {
    const result = engine.calculateService('net', target);
    assert.equal(result.gross, gross);
    assert.equal(result.net, target);
  }
  assert.equal(engine.calculateService('net', 93.51).gross, 100.01);
  assert.equal(engine.calculateService('gross', 100.51).irt, 6.53);
  assert.equal(engine.calculateService('gross', 100.51).net, 93.98);
  assert.equal(engine.calculateService('gross', 0.01).net, 0.01);
  assert.equal(engine.calculateService('gross', 1).irt, 0.07);
  assert.equal(engine.calculateService('net', 0.93).gross, 0.99);
  assert.equal(engine.calculateService('net', 935000000).gross, 1000000000);
  assert.throws(() => engine.calculateService('net', 935000000.01), /excede/);
  const highTarget = reference.find(row => row.gross === 500000.01).net;
  const firstHigh = reference.find(row => row.net === highTarget);
  assert.equal(engine.calculateService('net', highTarget).gross, firstHigh.gross);
});

test('Factura/recibo AGT anonimizada reproduz a retenção e o bruto mínimo', () => {
  const { gross, irt, net } = require('./fixtures/agt-service-withholding-2026.json');
  const expected = { gross, irt, net };
  for (const [direction, amount] of [['gross', gross], ['net', net]]) {
    const actual = engine.calculateService(direction, amount);
    for (const [key, value] of Object.entries(expected)) assert.equal(actual[key], value);
  }
  assert.equal(engine.calculateService('gross', 32085.55).net, 29999.99);
});

test('Entradas inválidas, nulas, negativas ou fora da precisão e domínio', () => {
  for (const value of [null, undefined, NaN, Infinity, -1, '500000', true, [], {}, 1.001, 1000000000.01]) {
    assert.throws(() => engine.calculate({ base: value }), /entre|decimais/);
    assert.throws(() => engine.solveInverse({ targetNet: value }), /entre|decimais/);
    assert.throws(() => engine.calculateService('gross', value), /entre|decimais/);
  }
  for (const status of ['', null, 'unknown', '__proto__', ['normal']]) {
    assert.throws(() => engine.calculate({ base: 100, status }), /contributiva/);
    assert.throws(() => engine.solveInverse({ targetNet: 100, status }), /contributiva/);
  }
  assert.throws(() => engine.calculateService('invalid', 0), /inválido/);
  assert.throws(() => engine.calculateService('net', 1000000000), /excede/);
});
