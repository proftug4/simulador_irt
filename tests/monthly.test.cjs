const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const source = file => readFileSync(join(__dirname, '..', file), 'utf8');
const core = source('math_core.js');
const math = runInNewContext(core + '\nmathCore');
const irt = runInNewContext(core + '\n' + source('payroll.js') + '\npayroll2026');
const irps = runInNewContext(core + '\n' + source('irps.js') + '\nirps2027');

test('Motores executáveis isoladamente e perfis imutáveis', () => {
  assert.doesNotMatch(core, /IRT|IRPS|2026|2027|meal|bracket|taxRound/i);
  assert.doesNotMatch(source('irps.js'), /payroll2026|require\s*\(|\bimport\b/);
  assert.doesNotMatch(source('payroll.js'), /irps2027|payroll2027|require\s*\(|\bimport\b/);
  function immutable(obj) {
    if (obj && typeof obj === 'object') {
      assert.ok(Object.isFrozen(obj));
      Object.values(obj).forEach(immutable);
    }
  }
  for (const engine of [irt, irps]) {
    immutable(engine.profiles);
    for (const [profile, r] of Object.entries(engine.profiles)) {
      for (const fact_date of [r.start, r.end]) {
        const row = engine.monthly({ b: 0, d: 1, profile, fact_date });
        assert.equal(row.net, -1);
        assert.equal(row.net_before_deductions, 0);
        assert.equal(row.negative_net, true);
        assert.equal(row.policy_version, r.version);
        assert.ok(row.notice);
      }
    }
  }
  assert.equal(irps.service('gross', 100).withholding, 6.5);
  assert.equal(irt.calculateService('gross', 100).irt, 6.5);
});

test('Validação técnica, datas, acumulados, prestações e parâmetros estritos', () => {
  for (const value of ['1.009', -1, 'NaN', 1.01, null, NaN, Infinity, '1000000000.01', true, '1e2', ' 1'])
    assert.throws(() => math.cents(value));
  assert.equal(math.cents('999999999.99'), 99999999999);
  assert.equal(math.cents(1000000000), 100000000000);
  assert.throws(() => math.quantize(1, 2, [1, 'typo']));
  for (const engine of [irt, irps]) {
    for (const input of [null, {}, { b: 0, get profile() { return 'R1'; } },
      Object.assign(Object.create({ profile: 'R1' }), { b: 0 }), { b: undefined }, { b: null }, { b: 1.1 }, { b: 100000000001 },
      { b: '1' }, { b: -1 }, { b: 0, profile: 'typo' }, { b: 0, status: 'typo' },
      { b: 0, profile: '__proto__' }, { b: 0, fact_date: null }, { b: 0, cap: 1 },
      { b: 0, fact_date: '2027-02-29' }, { b: 0, fact_date: '2026-02-29' }])
      assert.throws(() => engine.monthly(input));
  }
  assert.throws(() => irt.monthly({ b: 0, fact_date: '2027-01-01' }));
  for (const input of [{ prior_a: -1 }, { prior_a: 51600001 }, { prior_t: 51600001 },
    { f: 20000100 }, { n: 20000100 }, { allow_exceptional: 1 }, { fact_date: '2026-12-31' },
    { p: 99, excluded_p_fiscal: 100 }, { p: 99, excluded_p_contrib: 100 }])
    assert.throws(() => irps.monthly({ b: 20000000, ...input }));
});

test('Exclusões independentes, perfis de gratificação e arredondamento', () => {
  const input = { b: 25000000, a: 4300000, t: 4300000 };
  const cap = irps.monthly({ ...input, a: 4500000, t: 0 });
  assert.equal(cap.ea, 4300000);
  assert.equal(cap.irps, 1490400);
  const prior = irps.monthly({ ...input, prior_a: 51000000, prior_t: 50000000 });
  assert.deepEqual([prior.ea, prior.et], [600000, 1600000]);
  const standard = irps.monthly({ ...input, n: 12500000 });
  const alt = irps.monthly({ ...input, n: 12500000, profile: 'ALT_NATAL_SS' });
  assert.equal(standard.ss, alt.ss);
  assert.equal(alt.allocated_ss_natal, alt.ss - irps.monthly(input).ss);
  assert.equal(standard.autonomous - alt.autonomous, alt.allocated_ss_natal);
  assert.equal(alt.irps - standard.irps, 22500);
  const over = { ...input, f: 25000001, allow_exceptional: true };
  assert.equal(irps.monthly(over).irps - irps.monthly({ ...over, profile: 'ALT_EXCESS_ONLY' }).irps, 1500000);
  const split = { b: 20000100, f: 10000050 };
  assert.equal(irps.monthly({ ...split, profile: 'ALT_SEPARATE_ROUND' }).irps - irps.monthly(split).irps, 100);
  assert.equal(irt.monthly({ b: 20000150, profile: 'IRT2026_PRIMAVERA_OBS' }).irt, 1954000);
  assert.equal(irt.monthly({ b: 20000150 }).irt, 1954100);
});

test('Identidades, fracções e limites técnicos dos dois regimes', () => {
  for (const engine of [irt, irps]) {
    for (const profile of Object.keys(engine.profiles)) {
      for (const status of ['normal', 'retired']) {
        for (const b of [0, 1, 50, 100000001, 99999999999, 100000000000]) {
          const input = { b, a: b, t: b, o: b, f: b, n: b, d: b, profile, status };
          const row = engine.monthly(engine === irt ? { ...input, family: b } : { ...input, p: b });
          assert.equal(row.g + row.emp, row.cost);
          assert.equal(row.g - row.ss - (row.irt ?? row.irps) - b, row.net);
          assert.ok(Number.isSafeInteger(row.raw_tax.numerator));
          assert.ok(row.raw_tax.denominator > 0);
        }
      }
    }
  }
  const row = irt.monthly({ b: 19, family: 1, f: 14999982 });
  assert.equal(row.taxable.numerator, 300000001);
  assert.equal(row.taxable.denominator, 20);
  assert.equal(row.irt, 1250100);
});

test('Incidência por rubrica e parcela contributiva independente da exclusão fiscal', () => {
  for (const profile of Object.keys(irps.profiles)) {
    const row = irps.monthly({ profile, b: 10000, a: 100, t: 200, o: 400, f: 800, n: 1600,
      p: 3200, excluded_p_contrib: 1200, excluded_p_fiscal: 3000 });
    assert.equal(row.bi, 14300);
    assert.equal(row.ss, 429);
    assert.equal(row.emp, 1144);
  }
  const row = irps.calculate({ base: 100, family: 15, vacation: 50, christmas: 20, socialBenefits: 30 });
  assert.equal(row.inssBase, 120);
});

// Substituições confinadas à cópia em memória do teste, sem API de configuração fiscal.
function syntheticEngine(before, after) {
  const original = source('irps.js');
  const modified = original.replace(before, after);
  assert.notEqual(modified, original);
  return runInNewContext(core + '\n' + modified + '\nirps2027');
}

test('O perfil governa a incidência e os dois cortes do inverso', () => {
  const changed = syntheticEngine("'christmas', 'socialBalance'", "'vacation', 'socialBalance'");
  assert.equal(changed.monthly({ b: 10000, f: 150, n: 900 }).bi, 10150);
  const engine = syntheticEngine('bonusThreshold: 10000', 'bonusThreshold: 7500');
  for (const field of ['vacation', 'christmas']) {
    const input = { [field]: 10.01 };
    const before = engine.calculate({ ...input, base: 13.34 });
    const at = engine.calculate({ ...input, base: 13.35 });
    assert.equal(before.autonomousBase, 0);
    assert.equal(at.autonomousBase, 10.01);
    assert.ok(at.net < before.net);
    for (const targetNet of [before.net, (Math.round(before.net * 100) + 1) / 100]) {
      let cents = 0;
      while (cents < 1600 && engine.calculate({ ...input, base: cents / 100 }).net < targetNet) cents++;
      assert.ok(cents < 1600);
      assert.equal(engine.solveInverse({ ...input, targetNet }).base, cents / 100);
    }
  }
});

test('O inverso recusa alterações incompatíveis com a prova dos 200 cêntimos', () => {
  for (const [key, replacement] of [['normal: 300', 'normal: 4000'], ['totalRound: [100', 'totalRound: [200'],
    ['bonusThreshold: 10000', 'bonusThreshold: 0'], ['56000, 1900', '56001, 1900']]) {
    const engine = syntheticEngine(key, replacement);
    assert.throws(() => engine.solveInverse({ targetNet: 1 }), /hipóteses/);
  }
});
