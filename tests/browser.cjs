const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require('playwright');
const receipt = require('./fixtures/agt-service-withholding-2026.json');

const deployedUrl = process.env.IRT_TEST_URL;
const url = deployedUrl || 'http://localhost:3000/';
const root = join(__dirname, '..');
const names = [
  'calculate_angola_payroll_2026',
  'calculate_angola_salary_proposal_2026',
  'calculate_angola_service_withholding'
];

async function checkMoney(page, id, value, precision = 2) {
  const expected = await page.evaluate(({ amount, precision }) =>
    new Intl.NumberFormat('pt-AO', {
      style: 'currency', currency: 'AOA', minimumFractionDigits: 2, maximumFractionDigits: precision
    }).format(amount).replace('AOA', 'Kz'), { amount: value, precision });
  assert.ok((await page.locator('#' + id).textContent()).startsWith(expected), id + ' expected ' + expected);
}

async function invoke(page, name, input) {
  return page.evaluate(async ({ name, input }) => {
    if (window.toolsUnderTest) return window.toolsUnderTest[name].execute(input);
    const context = document.modelContext;
    const tool = (await context.getTools()).find(entry => entry.name === name);
    const result = await context.executeTool(tool, input, { signal: new AbortController().signal });
    return JSON.parse(result);
  }, { name, input });
}

async function load(browser, width, surface) {
  const mobile = width < 600;
  const page = await browser.newPage({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'warning' && message.text().includes('WebMCP:')) errors.push(message.text());
  });
  if (surface !== 'native') {
    await page.addInitScript(surface => {
      const fake = { registerTool(tool) { window.toolsUnderTest[tool.name] = tool; } };
      Object.defineProperty(document, 'modelContext', { value: surface === 'document' ? fake : undefined });
      Object.defineProperty(navigator, 'modelContext', { value: surface === 'navigator' ? fake : undefined });
      window.toolsUnderTest = {};
    }, surface);
  }
  if (!deployedUrl) {
    await page.route(url + '**', async route => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname === '/') await route.fulfill({ path: join(root, 'index.html'), contentType: 'text/html; charset=utf-8' });
      else if (pathname === '/payroll.js') await route.fulfill({ path: join(root, 'payroll.js'), contentType: 'text/javascript; charset=utf-8' });
      else await route.abort();
    });
  }
  const response = await page.goto(url);
  assert.ok(response?.ok(), 'HTTP ' + response?.status() + ' ' + url);
  if (surface === 'none') return { page, errors };
  await page.waitForFunction(async () => {
    const tools = window.toolsUnderTest ? Object.values(window.toolsUnderTest) : await document.modelContext?.getTools?.();
    return tools?.length === 3;
  }, null, { timeout: 5000 });
  const listed = await page.evaluate(async () => window.toolsUnderTest
    ? Object.keys(window.toolsUnderTest)
    : (await document.modelContext.getTools()).map(tool => tool.name));
  assert.deepEqual(listed.sort(), [...names].sort());
  return { page, errors };
}

async function checkLayout(page) {
  assert.ok(await page.evaluate(() => {
    const selected = document.querySelector('[aria-selected="true"]');
    const bounds = selected.getBoundingClientRect();
    return document.documentElement.scrollWidth <= innerWidth && bounds.right <= innerWidth;
  }));
}

async function checkModes(page) {
  await checkMoney(page, 'gross', 560000);
  await checkMoney(page, 'net', 459142);
  await page.locator('#tab-salary').focus();
  await page.keyboard.press('End');
  assert.equal(await page.locator('#tab-service').getAttribute('aria-selected'), 'true');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#tab-inverse').getAttribute('aria-selected'), 'true');

  const salary = await invoke(page, names[0], { base: 500000.25 });
  assert.deepEqual(salary, {
    year: 2026, gross: 500000.25, workerInss: 15000.01, taxableIncome: 485000.24,
    irt: 84401, net: 400599.24, employerInss: 40000.02, employerCost: 540000.27, currency: 'AOA'
  });
  assert.equal(await page.locator('#tab-salary').getAttribute('aria-selected'), 'true');
  for (const [id, value] of Object.entries({
    gross: salary.gross, 'inss-worker': salary.workerInss, taxable: salary.taxableIncome,
    irt: salary.irt, net: salary.net, 'inss-employer': salary.employerInss, 'employer-cost': salary.employerCost,
    'inss-base': 500000.25, 'tax-before-inss': 500000.25
  })) await checkMoney(page, id, value);
  await checkLayout(page);

  await page.locator('#base').fill('-1');
  assert.equal(await page.locator('#base').getAttribute('aria-invalid'), 'true');
  assert.ok(await page.locator('#error-box').isVisible());
  assert.ok(await page.locator('#net').isHidden());
  await page.locator('#base').fill('500000.001');
  assert.ok(await page.locator('#error-box').isVisible());
  await page.locator('#base').fill('500000.25');
  assert.ok(await page.locator('#error-box').isHidden());
  await checkMoney(page, 'net', salary.net);
  await page.locator('#tax-table').locator('xpath=ancestor::details').locator('summary').click();
  assert.equal(await page.locator('#tax-table tr').count(), 11);
  assert.match(await page.locator('#tax-table tr.current').textContent(), /Acima de/);
  await checkLayout(page);
  await page.locator('#reset').click();
  await checkMoney(page, 'net', 0);
  const fraction = await invoke(page, names[0], { base: 0.19, family: 0.01, vacation: 149999.82 });
  assert.equal(fraction.taxableIncome, 150000.0005);
  await checkMoney(page, 'taxable', fraction.taxableIncome, 4);
  await checkMoney(page, 'irt', 12501);

  const offer = await invoke(page, names[1], { targetNet: 150000 });
  assert.deepEqual(offer, {
    year: 2026, targetNet: 150000, baseSalary: 169982, gross: 169982, workerInss: 5099.46,
    irt: 14882, net: 150000.54, employerCost: 183580.56, currency: 'AOA'
  });
  await checkMoney(page, 'inv-base-result', offer.baseSalary);
  await checkMoney(page, 'inv-net-achieved', offer.net);
  await checkMoney(page, 'inv-taxable', 164882.54);
  await checkMoney(page, 'inv-irt', offer.irt);
  assert.match(await page.locator('#inv-gap').textContent(), /excede/);
  await page.locator('#inv-net').fill('137562.49');
  await checkMoney(page, 'inv-base-result', 141817);
  assert.match(await page.locator('#inv-gap').textContent(), /corresponde/);
  await checkLayout(page);

  const service = await invoke(page, names[2], { direction: 'net', amount: receipt.net });
  assert.deepEqual(service, receipt);
  await checkMoney(page, 'service-gross', service.gross);
  await checkMoney(page, 'service-net', service.net);
  await page.locator('#service-direction').selectOption('gross');
  await page.locator('#service-amount').fill(String(receipt.gross));
  await checkMoney(page, 'service-net', service.net);
  await checkMoney(page, 'service-irt', service.irt);
  assert.match(await page.locator('#service-formula').textContent(), /cêntimo mais próximo/);
  assert.deepEqual(await invoke(page, names[2], { direction: 'gross', amount: receipt.gross }), receipt);
  await assert.rejects(invoke(page, names[2], { direction: 'gross', amount: null }));
  await assert.rejects(invoke(page, names[0], {}));
  await assert.rejects(invoke(page, names[1], {}));
  await checkLayout(page);
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.IRT_CHROMIUM,
    args: ['--enable-features=WebMCP,WebMCPTesting']
  });
  try {
    for (const [width, surface] of [[1280, 'native'], [390, 'native'], [320, 'navigator'], [280, 'document']]) {
      const { page, errors } = await load(browser, width, surface);
      await checkModes(page);
      assert.deepEqual(errors, []);
      if (process.env.IRT_SCREENSHOTS && [1280, 390].includes(width)) {
        await mkdir(process.env.IRT_SCREENSHOTS, { recursive: true });
        for (const mode of ['salary', 'inverse', 'service']) {
          await page.locator('#tab-' + mode).click();
          await page.screenshot({ path: join(process.env.IRT_SCREENSHOTS, mode + '-' + width + '.png'), fullPage: true });
        }
      }
      console.log(width + ' px — três modos e WebMCP (' + surface + ')');
      await page.close();
    }
    const { page, errors } = await load(browser, 390, 'none');
    await checkMoney(page, 'net', 459142);
    await page.locator('#tab-service').click();
    await checkMoney(page, 'service-net', 467500);
    assert.deepEqual(errors, []);
    console.log('Navegador sem WebMCP — interface disponível');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
