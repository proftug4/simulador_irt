// Servir localmente os cinco scripts, sem qualquer aplicação ou serviço externo.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function main() {
  const url = new URL(process.env.IRT_TEST_URL);
  assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
  const browser = await chromium.launch({ executablePath: process.env.IRT_CHROMIUM });
  try {
    const page = await browser.newPage();
    await page.goto(url.href);
    const result = await page.evaluate(async () => {
      const worker = new Worker('optimiser-worker.js');
      const axis = (min, max) => ({ min, max });
      const request = { mode: 'M1', fixed_gross: 30000000, confirmed: true, reference: { b: 30000000 },
        scenario: { contract: 'new', meal_calendar: [1,2,3,4,5,6,8,9,10,11,12], pn_bp: 7500 },
        domain: { b: axis(21400000, 30000000), a: axis(0, 4300000), t: axis(0, 4300000) }, refine: {} };
      let id = 1, ticks = 0, progress = 0, cancelAt;
      const tick = setInterval(() => ticks++, 10);
      function send(type, extra = {}, cancel = false) {
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Tempo de teste excedido.')), 60000);
          worker.onerror = event => reject(new Error(event.message));
          worker.onmessage = ({ data }) => {
            if (data.id !== id) return reject(new Error('Resposta inesperada.'));
            if (data.type === 'progress') {
              progress++;
              if (cancel && !cancelAt && data.progress.evaluations >= 32) {
                cancelAt = performance.now();
                worker.postMessage({ id, type: 'cancel' });
              }
              return;
            }
            clearTimeout(timer);
            if (data.type === 'error') reject(new Error(data.message));
            else resolve(data);
          };
          worker.postMessage({ id, type, ...extra });
        });
      }
      try {
        const run = await send('start', { request });
        const first = await send('page', { size: 100 });
        const rest = await send('page', { offset: 100, size: 100 });
        const best = await send('page', { group: 'best' });
        const count = new Set([...first.rows, ...rest.rows].map(r => [r.values.b, r.values.a, r.values.t].join(','))).size;
        await send('clear');
        id++;
        const stopped = await send('start', { request }, true);
        const latency = performance.now() - cancelAt;
        const partial = await send('page', { group: 'rows', size: 1 });
        return { duration: run.elapsed, evaluations: run.metadata.evaluations, coverage: run.metadata.coverage,
          count, best: best.rows[0].values.net_month, ticks, progress, latency,
          cancelled: stopped.metadata.stop, partial: partial.total, certified: stopped.metadata.certified };
      } finally {
        clearInterval(tick);
        worker.terminate();
      }
    });
    console.log(browser.version(), result);
    assert.equal(result.evaluations, 3142);
    assert.equal(result.count, 170);
    assert.equal(result.coverage, 'sample');
    assert.equal(result.best, 28220000);
    assert.equal(result.cancelled, 'cancelled');
    assert.equal(result.certified, false);
    assert.ok(result.partial >= 32 && result.partial < 3142);
    assert.ok(result.ticks > 0 && result.progress > 1);
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
