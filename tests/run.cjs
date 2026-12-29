// Usage: node tests/run.cjs [filter]   filter matches the file name or the test name
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const url = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const filter = process.argv[2] || '';

(async () => {
  const tests = fs.readdirSync(__dirname)
    .filter((f) => f.endsWith('.test.cjs'))
    .sort()
    .flatMap((f) => require(path.join(__dirname, f)).map((t) => ({ ...t, file: f })))
    .filter((t) => t.name.includes(filter) || t.file.startsWith(filter + '.'));
  if (!tests.length) {
    console.log('No tests match "' + filter + '"');
    process.exit(1);
  }

  const browser = await chromium.launch();
  let failed = 0;
  const queue = tests.slice();
  const worker = async () => {
    for (let t; (t = queue.shift());) await runOne(t);
  };
  const runOne = async (t) => {
    const context = await browser.newContext({
      viewport: t.viewport || { width: 1440, height: 900 },
      ...t.context,
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
      await page.goto(url);
      await page.waitForTimeout(3000); // hero entrance
      await t.run(page);
      if (errors.length) throw new Error('page error: ' + errors.join('; '));
      console.log('PASS ' + t.name);
    } catch (err) {
      failed++;
      console.log('FAIL ' + t.name + ': ' + err.message);
    }
    await context.close();
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  await browser.close();
  console.log(`${tests.length - failed}/${tests.length} passed`);
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
