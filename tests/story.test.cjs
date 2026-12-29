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
  {
    name: 'story headline does not orphan Host on a phone',
    viewport: { width: 390, height: 844 },
    run: async (page) => {
      const lines = await page.$eval('#story .story-title', (el) => {
        const node = el.querySelector('.keep') ? el.querySelector('.keep') : el;
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        const top = (word) => {
          walker.currentNode = node;
          for (let t = walker.nextNode(); t; t = walker.nextNode()) {
            const at = t.data.indexOf(word);
            if (at < 0) continue;
            const range = document.createRange();
            range.setStart(t, at);
            range.setEnd(t, at + word.length);
            return Math.round(range.getBoundingClientRect().top);
          }
        };
        return [top('Radio'), top('Host.')];
      });
      assert.strictEqual(lines[0], lines[1], `Radio and Host. split: ${lines}`);
    },
  },
  {
    name: 'story kept words fit a 320px phone',
    viewport: { width: 320, height: 640 },
    run: async (page) => {
      await page.evaluate(() => document.fonts.ready);
      const [right, edge] = await page.$eval('#story .keep', (el) => [
        el.getBoundingClientRect().right,
        el.closest('.room-text').getBoundingClientRect().right,
      ]);
      assert(right <= edge + 0.5, `.keep reaches ${right}, column ends ${edge}`);
    },
  },
];
