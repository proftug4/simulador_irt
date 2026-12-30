// Fluxos reais por HTTP local. Só usa os exemplos sintéticos do ensaio.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const url = new URL('optimizador.html', process.env.IRT_TEST_URL);
assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname));
const allowed = new Set(['optimizador.html', 'optimizador.css', 'optimizador.js', 'math_core.js',
  'irps.js', 'payroll.js', 'annual.js', 'optimiser.js', 'optimiser-worker.js'].map(file => new URL(file, url).href));
const clean = text => text.replace(/\s/g, '');
async function exercise(browser, width) {
  const context = await browser.newContext({ viewport: { width, height: 910 }, serviceWorkers: 'block' });
  const errors = [], requests = [];
  context.on('request', req => {
    requests.push(req.url());
    if (req.method() !== 'GET' || !allowed.has(req.url())) errors.push('Pedido fora dos recursos previstos.');
  });
  const p = await context.newPage();
  const downloads = [];
  p.on('download', download => downloads.push(download));
  p.setDefaultTimeout(25000);
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', ({ data }) => {
          if (data.type === 'done') this.postMessage({ type: 'cancel', id: data.id });
        });
      }
    };
    for (const target of [document, navigator]) Object.defineProperty(target, 'modelContext', { value: undefined });
  });
  async function manualGrid() {
    await p.locator('#options summary').click();
    await p.check('#manual');
  }
  const click = async id => {
    await p.locator('#' + id).click();
    if (id === 'reset') await manualGrid();
  };
  const fill = (id, value) => p.locator('#' + id).fill(String(value));
  const choose = (id, value) => p.locator('#' + id).selectOption(String(value));
  const read = async id => clean(await p.locator('#' + id).innerText());
  const mode = n => p.locator('.modes label').nth(n - 1).click();
  const wait = async id => {
    if (id === 'list button') {
      await p.waitForSelector('#export:visible');
      if (!await p.locator('#alternatives').evaluate(d => d.open)) await p.locator('#alternatives summary').click();
    }
    await p.locator('#' + id).first().waitFor({ state: 'visible' });
  };
  const checkWidth = async () => {
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (width < 900) assert.deepEqual(await p.evaluate(() =>
      [...document.querySelectorAll('.tablebox, table, tbody, td, th, tr')].filter(e =>
        !e.closest('thead') && e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.tagName)), []);
    assert.ok(overflow <= 1, width + ' px, excesso ' + overflow);
  };
  const snap = async name => {
    if (!process.env.IRT_SCREENSHOTS) return;
    await mkdir(process.env.IRT_SCREENSHOTS, { recursive: true });
    await p.screenshot({ path: join(process.env.IRT_SCREENSHOTS, name + '-' + width + '.png') });
  };
  async function run(empty = false) {
    await p.check('#confirm');
    await click('run');
    await wait(empty ? 'results' : 'list button');
    await checkWidth();
  }
  async function exportSelection() {
    const pending = p.waitForEvent('download');
    await click('export');
    const download = await pending;
    assert.equal(download.suggestedFilename(), 'simulacao-remuneratoria.json');
    return JSON.parse(await require('node:fs/promises').readFile(await download.path(), 'utf8'));
  }
  async function metric(name, amount) {
    if (!await p.locator('#detail .breakdown').evaluate(d => d.open)) await p.locator('#detail .breakdown summary').click();
    const tr = p.locator('#detail table').first().locator('tr').filter({ has: p.getByRole('rowheader', { name, exact: true }) });
    assert.equal(clean(await tr.locator('td').nth(1).innerText()), amount);
  }
  async function simpleFlows() {
    const reset = () => p.click('#reset');
    const submit = async () => {
      assert.ok(await p.isHidden('#error'), await read('error'));
      await p.check('#confirm');
      await p.click('#run');
      await wait('export');
      assert.doesNotMatch(await read('resultStatus'), /parcial/i);
      await checkWidth();
    };
    const capture = async name => {
      await p.locator('#detail').evaluate(node => node.scrollIntoView({ block: 'start' }));
      await snap(name);
    };
    const approve = async () => {
      for (const id of ['contractSchedule', 'restructure', 'authorise']) await p.check('#' + id);
    };
    const contract = async (b, a, t, o, protectedO) => {
      await choose('contract', 'existing');
      for (const [id, v] of Object.entries({ refb:b, refa:a, reft:t, refo:o })) await fill(id, v);
      await choose('preserve', 'exact');
      await click('suggestRights');
      await p.check('#transfer');
      await fill('protectedO', protectedO);
      assert.ok(await p.isHidden('#other'));
      assert.equal(await p.isChecked('#authorise'), false);
      await approve();
    };
    await reset();
    assert.equal(await p.locator('#options').evaluate(d => d.open), false);
    await submit();
    await metric('Líquido normal', '282200,00');
    await mode(2);
    for (const [value, cost] of [[250000,281880],[500000,613440],[1000000,1300320],[100000,112320]]) {
      await fill('target', value);
      assert.ok(await p.isHidden('#results'));
      assert.ok(await p.isHidden('#axes'));
      assert.match(await p.textContent('#planInfo'), /Bases de apoio/);
      await submit();
      await metric('Custo normal', cost + ',00');
      if (value === 250000) await capture('simples');
    }
    await mode(3);
    await submit();
    await metric('Líquido anual', '3636154,00');
    await manualGrid();
    await fill('bMax', 360000);
    await mode(1);
    await fill('gross', 370000);
    assert.equal(await p.inputValue('#bMax'), '360000');
    await p.uncheck('#manual');
    assert.match(await read('planTitle'), /automática/);
    await p.check('#manual');
    assert.equal(await p.inputValue('#bMax'), '360000');
    await reset();
    await contract(205000, 32000, 33000, 30000, 9000);
    assert.equal(await p.inputValue('#minGross'), '3805000');
    assert.match(await read('room'), /Disponívelaté21000,00/);
    await submit();
    await capture('transferencia');
    await metric('Outros complementos', '9000,00');
    await metric('Líquido anual', '3568317,00');
    const selected = await exportSelection();
    assert.equal(selected.request.scenario.rights.transfer_confirmed, true);
    assert.equal(selected.request.scenario.rights.restructure_confirmed, true);
    assert.equal(selected.request.scenario.o, 3000000);
    assert.equal(selected.selection.o, 900000);
    assert.equal(selected.transfer.amount, 2100000);
    assert.equal(selected.transfer.protected, 900000);
    assert.equal(selected.differences.o.absolute, -2100000);
    assert.equal(selected.transfer.ordinaryDeltas.length, 12);
    assert.deepEqual(selected.transfer.lossMonths, []);
    await p.locator('#alternatives summary').click();
    await choose('group', 'rows');
    await wait('list button');
    await choose('order', 'o');
    await wait('list button');
    await metric('Outros complementos', '30000,00');
    assert.equal((await exportSelection()).transfer.amount, 0);
    await fill('minGross', 4000000);
    await click('suggestRights');
    assert.equal(await p.inputValue('#minGross'), '4000000');
    await approve();
    assert.equal(await p.getAttribute('#error', 'data-kind'), 'infeasibility_proven');
    assert.match(await read('error'), /brutoanualgarantido/);
    await p.check('#confirm');
    await click('run');
    assert.ok(await p.isHidden('#results'));
    await fill('protectedO', 31000);
    assert.equal(await p.isChecked('#authorise'), false);
    assert.match(await read('error'), /excede/);
    await reset();
    await p.locator('#schedule summary').click();
    await choose('meal', 12);
    await fill('gross', 257000);
    await contract(200000, 1000, 43000, 12000, 1000);
    await submit();
    assert.match(await read('detail'), /Dezembro-8963,00Kz/);
    await capture('dezembro');
    const loss = await exportSelection();
    assert.deepEqual(loss.transfer.lossMonths, [12]);
    assert.equal(loss.transfer.ordinaryDeltas[11], -896300);
    assert.equal(loss.differences.net_month.absolute, 273500);
    await metric('Mínimo ordinário', '229691,00');
    await p.locator('#detail summary').last().click();
    await checkWidth();
    await p.locator('#advanced summary').click();
    await fill('gmin_ordinary', '229691,01');
    await submit();
    assert.ok((await exportSelection()).selection.min_ordinary >= 22969101);
    await choose('meal', 0);
    assert.equal(await p.isChecked('#authorise'), false);
    assert.equal(await p.isChecked('#contractSchedule'), false);
    assert.ok(await p.isHidden('#results'));
  }
  const start = performance.now();
  try {
    await p.goto(url.href);
    await p.waitForSelector('#run:enabled');
    const loaded = requests.length;
    await context.setOffline(true);
    await checkWidth();
    await snap('inicio');
    assert.match(await read('estimate'), /^1936pares/);
    assert.equal(await read('netRef'), '268440,00Kz');
    await p.locator('.modes input').first().focus();
    await p.keyboard.press('ArrowRight');
    await wait('target');
    await manualGrid();
    assert.match(await read('estimate'), /^389136/);
    assert.match(await read('warning'), /podeparar/);
    await click('preset');
    assert.match(await read('estimate'), /^496/);
    await p.focus('#confirm');
    await p.keyboard.press('Space');
    await p.keyboard.press('Tab');
    assert.equal(await p.evaluate(() => document.activeElement.id), 'run');
    await p.keyboard.press('Enter');
    await wait('list button');
    await checkWidth();
    assert.match(await read('resultStatus'), /358admissíveis.*6melhores.*26nafronteira/);
    await metric('Líquido normal', '250422,00');
    await metric('Custo normal', '281880,00');
    await metric('Líquido anual', '3160359,00');
    assert.match(await read('detail'), /422,00Kz/);
    assert.match(await read('detail'), /n\/a/);
    await snap('alvo');
    await choose('group', 'frontier');
    await wait('list button');
    assert.equal(await read('page'), '1–6de26');
    await click('next');
    await wait('list button');
    assert.equal(await read('page'), '7–12de26');
    await choose('order', 'net_year');
    await wait('list button');
    await mode(3);
    assert.ok(await p.isHidden('#results'));
    await run();
    await metric('Líquido anual', '3426984,00');
    await metric('Custo anual', '3914560,00');
    assert.match(await read('detail'), /285440,00Kz/);
    await click('reset');
    await p.locator('#schedule summary').click();
    await choose('meal', 7);
    await fill('N', 75);
    await p.locator('#advanced summary').click();
    await p.check('#refine');
    await run();
    assert.match(await read('resultStatus'), /3142avaliações.*170nafronteira/);
    await metric('Líquido normal', '282200,00');
    await metric('Líquido anual', '3581188,00');
    assert.match(await read('detail'), /Médiamensaldelíquido298432,33Kz/);
    await metric('Custo anual', '4121900,00');
    await metric('Mínimo ordinário', '240283,00');
    await p.locator('#detail summary').last().click();
    assert.equal(await p.locator('#detail details:last-of-type tbody tr').count(), 12);
    await checkWidth();
    await snap('piloto');
    if ([1280, 320].includes(width)) {
      await click('csjb');
      assert.equal(await p.inputValue('#meal'), '0');
      await fill('limit', 2);
      await choose('fifth', 'b');
      await run();
      assert.match(await read('resultStatus'), /parcialporlimitedeavaliações/i);
      assert.equal(downloads.length, 0);
      const partial = await exportSelection();
      assert.equal(partial.coverage, 'partial');
      assert.equal(partial.stop, 'evaluations');
      assert.equal(partial.evaluations, 2);
      assert.equal(partial.certified, false);
      assert.equal(partial.objective, 'net_month');
      assert.equal(partial.request.confirmed, true);
      assert.equal(partial.request.refine.step, 10000);
      assert.equal(partial.refinement.centres, 8);
      assert.equal(partial.budget.evaluations, 2);
      assert.equal(partial.request.fifth, 'b');
      assert.equal(partial.dimensions.length, 5);
      assert.equal(partial.dimensions.at(-1), 'b');
      assert.match(partial.scope, /Apenas a selecção e a referência/);
      await click('reset');
      await mode(2);
      await p.check('#confirm');
      await click('run');
      await click('cancel');
      await wait('results');
      assert.match(await read('resultStatus'), /parcialporcancelamento/);
      assert.doesNotMatch(await read('resultTitle'), /inviável|semsolução/i);
      await click('run');
      await fill('target', 'NaN');
      await p.waitForSelector('#run:enabled');
      assert.ok(await p.isHidden('#results'));
      assert.ok(await p.isVisible('#error'));
      await click('reset');
      for (const [id, bad] of [['refb', '1.009'], ['refb', ''], ['refb', 'NaN'], ['aStep', 0],
        ['bMin', 310000], ['aMax', 43001], ['gross', '-1']]) {
        await fill(id, bad);
        assert.ok(await p.isVisible('#error'), id);
        assert.ok(await p.isHidden('#results'));
        await click('reset');
      }
      await p.locator('#schedule summary').click();
      await fill('F', '50,001');
      assert.ok(await p.isVisible('#error'));
      await fill('F', '100,01');
      assert.ok(await p.isVisible('#error'));
      await fill('F', '50,00');
      await choose('contract', 'existing');
      assert.ok(await p.isVisible('#error'));
      for (const [id, v] of Object.entries({ refb:205000, refa:32000, reft:33000, refo:30000,
        minGross:3805000, minF:102500, minN:102500 })) await fill(id, v);
      await choose('preserve', 'exact');
      await click('protect');
      await p.check('#override');
      await fill('other', 9000);
      assert.ok(await p.isVisible('#error'));
      await p.check('#restructure');
      assert.match(await read('error'), /condiçõesvigentes/);
      await p.check('#contractSchedule');
      await choose('meal', 12);
      assert.equal(await p.isChecked('#contractSchedule'), false);
      assert.match(await read('error'), /condiçõesvigentes/);
      assert.equal(await read('netRef'), '—');
      await choose('meal', 0);
      await p.check('#restructure');
      await p.check('#contractSchedule');
      await run();
      await metric('Líquido anual', '3568317,00');
      assert.match(await read('context'), /dominada/);
      await p.locator('#compare summary').click();
      await click('copy');
      await fill('altb', 200000);
      await fill('alta', 45000);
      await fill('altF', 101);
      await choose('profile', 'ALT_EXCESS_ONLY');
      await click('compareRun');
      assert.ok(await p.isVisible('#altError'));
      await p.check('#exception');
      await fill('fact', '2026-06-01');
      await click('compareRun');
      assert.match(await read('altOutput'), /contrafactual/);
      assert.match(await read('altOutput'), /IRT2026/);
      assert.match(await read('altOutput'), /excepcional/);
      await metric('Líquido anual', '3568317,00');
      await checkWidth();
      await click('reset');
      await mode(2);
      await p.locator('#schedule summary').click();
      for (const [id, value] of Object.entries({ target:188000, N:75, bMin:201000, bMax:202000, aMax:2000, tMax:2000 }))
        await fill(id, value);
      assert.match(await read('estimate'), /^18posições/);
      await run();
      assert.match(await read('resultStatus'), /17admissíveis.*9nafronteira/);
      await choose('group', 'frontier');
      await wait('list button');
      for (const button of await p.locator('#list button').all()) {
        await button.click();
        if (await p.isVisible('#peers')) break;
      }
      const n = Number((await read('peers')).match(/Ver(\d+)/)[1]);
      assert.ok(n > 1);
      await click('peers');
      await wait('list button');
      assert.equal(await read('page'), '1–' + n + 'de' + n);
      await choose('NMonth', 7);
      await p.locator('#advanced summary').click();
      await fill('gmin_ordinary', 999999);
      assert.equal(await p.getAttribute('#error', 'data-kind'), 'infeasibility_proven');
      await fill('gmin_ordinary', 200000);
      await run(true);
      assert.match(await read('resultTitle'), /^Nenhumaproposta/);
      for (const [id, value] of Object.entries({ bMax:201000, aMax:0, tMax:0 })) await fill(id, value);
      await run(true);
      assert.match(await read('resultTitle'), /^Inviável/);
      await fill('gmin_ordinary', 0);
      await fill('target', 180000);
      await run();
      assert.match(await read('resultTitle'), /^Óptimomatemáticocertificado/);
      assert.match(await read('detail'), /Natal.*Julho/);
      assert.equal(downloads.length, 1);
      const snapshot = await exportSelection();
      assert.equal(snapshot.selection.b, 20100000);
      assert.equal(snapshot.reference.b, 30000000);
      assert.equal(snapshot.scenario.n_month, 7);
      assert.equal(snapshot.scenario.profile, 'R1');
      assert.equal(snapshot.coverage, 'cent');
      assert.equal(snapshot.certified, true);
      assert.equal(snapshot.differences.b.absolute, -9900000);
      await metric('Alimentação', '0,00');
      const baseRow = p.locator('#detail table').first().locator('tr').filter({
        has: p.getByRole('rowheader', { name: 'Vencimento base', exact: true })
      });
      assert.equal(clean(await baseRow.locator('td').nth(2).innerText()), '-99000,00');
      await click('reset');
      await mode(3);
      for (const [id, value] of Object.entries({ bMin:200000, bMax:200000,
        aMax:0, tMax:0, budget:'90071992547409,91' })) await fill(id, value);
      await run();
      assert.match(await read('detail'), /Saldodoorçamento90071989747409,91Kz/);

      await click('reset');
      await mode(3);
      for (const [id, value] of Object.entries({ refb:100000000, bMin:100000000, bMax:100000000,
        aMax:0, tMax:0, budget:10000000000 })) await fill(id, value);
      await run();
      await metric('Custo anual', '1400000000,00');
      await choose('contract', 'existing');
      for (const [id, value] of Object.entries({ minGross:1300000000, minF:50000000, minN:50000000 }))
        await fill(id, value);
      await p.check('#contractSchedule');
      await run();
      await metric('Custo anual', '1400000000,00');
      const existing = await exportSelection();
      assert.equal(existing.request.contract_schedule_confirmed, true);
      assert.equal(existing.request.confirmed, true);
      assert.equal(existing.scenario.policy_version, 'IRPS-2027-12/26-v0.3');
      await mode(2);
      await choose('metric', 'net_year');
      await fill('target', '1000000000,01');
      await run(true);
      assert.match(await read('resultTitle'), /^Inviável/);
      await mode(3);
      await fill('budget', '90071992547409,92');
      assert.ok(await p.isVisible('#error'));
      await fill('refb', '1000000000,01');
      assert.ok(await p.isVisible('#error'));
      await click('reset');
      await p.locator('#compare summary').click();
      await fill('altb', 250000);
      await fill('alta', 45000);
      await click('compareRun');
      await p.locator('#altOutput .breakdown summary').click();
      await checkWidth();
      assert.match(await read('altOutput'), /14904,00/);
      assert.match(await read('altOutput'), /271246,00/);
      const january = p.locator('#altOutput table').first().locator('tbody tr').first();
      assert.deepEqual((await january.locator('td').allTextContents()).map(clean),
        ['43000,00', '2000,00', '0,00', '0,00']);
    }
    await simpleFlows();
    assert.equal(requests.length, loaded);
    assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]), [0, 0, '']);
    assert.deepEqual(errors, []);
    console.log(width, 'px, três modos sem rede,', Math.round(performance.now() - start), 'ms');
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.IRT_CHROMIUM });
  try {
    for (const width of [1280, 390, 320, 280]) await exercise(browser, width);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
