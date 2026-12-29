const assert = require('assert');

const phone = { width: 390, height: 844 };

module.exports = [
  {
    name: 'story content',
    run: async (page) => {
      const text = async (sel) => (await page.locator(sel).allTextContents()).join(' ').trim();
      assert.strictEqual(await text('#story .room-label'), '(01) Story');
      const bio = await text('#story .wall-text');
      for (const s of ['radio', 'tv', 'durban']) {
        assert(bio.toLowerCase().includes(s), `bio lacks ${s}`);
      }
      assert(!/award|winner|\b(19|20)\d\d\b/i.test(bio), `unsupported claim in bio: ${bio}`);
      assert.strictEqual(await page.locator('#story .placeholder').count(), 0);
      assert.strictEqual(await text('#story .wall-label'), 'Plate 01 — Instagram, @me_reecedry');
    },
  },
  {
    name: 'story label invents no year',
    run: async (page) => {
      const label = await page.textContent('#story .wall-label');
      assert(!/\b(19|20)\d\d\b/.test(label), `year in label: ${label}`);
    },
  },
  {
    name: 'story stacks on phone',
    viewport: phone,
    run: async (page) => {
      const box = await page.locator('#story .frame').boundingBox();
      assert(box, 'no frame');
      assert(box.x >= 16, `frame left ${box.x}`);
      assert(box.x + box.width <= 374, `frame right ${box.x + box.width}`);
      const bio = await page.locator('#story .wall-text').first().boundingBox();
      assert(box.y >= bio.y + bio.height, 'frame not below the text');
    },
  },
];
