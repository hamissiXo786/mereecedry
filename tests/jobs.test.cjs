const assert = require('assert');

const phone = { width: 390, height: 844 };

const tops = (page) => page.locator('#jobs .credit').first().evaluate((row) => ({
  role: row.querySelector('.role').offsetTop,
  work: row.querySelector('.work').offsetTop,
}));

const group = (page, name) => page.locator('#jobs .credit-group', {
  has: page.locator('h3', { hasText: name }),
});

module.exports = [
  {
    name: 'jobs groups',
    run: async (page) => {
      assert.strictEqual((await page.locator('#jobs .room-label').textContent()).trim(), 'Room II — Jobs');
      const heads = (await page.locator('#jobs .credit-group h3').allTextContents()).map((s) => s.trim());
      assert.deepStrictEqual(heads, ['Radio', 'Television', 'Live & Corporate MC']);
    },
  },
  {
    name: 'jobs radio credit',
    run: async (page) => {
      const row = group(page, 'Radio').locator('.credit').first();
      const expected = { role: 'Presenter', work: 'Durban Youth Radio', place: 'Durban', year: 'To confirm' };
      for (const [cls, value] of Object.entries(expected)) {
        assert.strictEqual((await row.locator('.' + cls).textContent({ timeout: 1000 })).trim(), value, cls);
      }
    },
  },
  {
    name: 'jobs slots marked',
    run: async (page) => {
      for (const name of ['Television', 'Live & Corporate MC']) {
        const rows = await group(page, name).locator('.credit').allTextContents();
        assert(rows.some((t) => /to add/i.test(t)), `${name} has no "to add" slot`);
      }
      const all = await page.textContent('#jobs');
      assert(!/\b(19|20)\d\d\b/.test(all), `year in jobs: ${all}`);
    },
  },
  {
    name: 'jobs columns on desktop',
    run: async (page) => {
      const t = await tops(page);
      assert.strictEqual(t.role, t.work);
    },
  },
  {
    name: 'jobs rows stack on phone',
    viewport: phone,
    run: async (page) => {
      const t = await tops(page);
      assert(t.work > t.role, `work ${t.work} not below role ${t.role}`);
      for (const row of await page.locator('#jobs .credit').all()) {
        const box = await row.boundingBox();
        assert(box.x >= 16 && box.x + box.width <= 374, `row outside gutter: ${box.x} ${box.width}`);
      }
    },
  },
  {
    name: 'jobs hover still under reduced motion',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      const duration = await page.locator('#jobs .credit').first()
        .evaluate((row) => getComputedStyle(row).transitionDuration);
      assert.strictEqual(duration, '0s');
    },
  },
];
