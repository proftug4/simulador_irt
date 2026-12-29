// Teste local do carregamento facultativo sem modificar o HTML da aplicação.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { join } = require('node:path');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.IRT_CHROMIUM });
  try {
    for (const standalone of [true, false]) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      if (!standalone) {
        const url = new URL(process.env.IRT_TEST_URL);
        assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
        assert.ok((await page.goto(url.href)).ok());
      }
      const scripts = standalone ? ['math_core.js', 'irps.js', 'annual.js'] : ['annual.js'];
      for (const script of scripts) await page.addScriptTag({ path: join(__dirname, '..', script) });
      const result = await page.evaluate(() => annual2027.calculate({ b: 10000000 }));
      assert.equal(result.net_year, 125250000);
      assert.equal(result.month_rows.length, 12);
      if (!standalone) {
        assert.equal(await page.evaluate(() => payroll2027.calculate({ base: 100000 }).net), 97000);
        assert.equal(await page.evaluate(() => payroll2026.calculate({ base: 100000 }).net), 97000);
      }
      assert.deepEqual(errors, []);
      console.log(standalone ? 'Anual isolado aprovado' : 'Anual com simulador aprovado');
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
