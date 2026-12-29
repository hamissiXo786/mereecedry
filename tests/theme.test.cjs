const assert = require('assert');

const phone = { width: 390, height: 844 };
const GROUND = 'rgb(18, 17, 16)';
const CREAM = 'rgb(239, 238, 233)';

const style = (page, sel, prop) =>
  page.$eval(sel, (el, p) => getComputedStyle(el).getPropertyValue(p), prop);

module.exports = [
  {
    name: 'rooms are dark',
    run: async (page) => {
      assert.strictEqual(await style(page, 'body', 'background-color'), GROUND);
      assert.strictEqual(await style(page, '#story', 'background-color'), GROUND);
      assert.strictEqual(await style(page, '#story', 'color'), CREAM);
    },
  },
  {
    name: 'room labels',
    run: async (page) => {
      assert.deepStrictEqual(await page.locator('h2.room-label').allTextContents(),
        ['(01) Story', '(02) Jobs', '(03) Gallery', '(04) Message']);
      assert.strictEqual(await style(page, '#story .room-label', 'text-transform'), 'none');
      assert.strictEqual(await style(page, '#story .room-label', 'font-size'), '14px');
      assert.strictEqual(await style(page, '#story .room-label', 'color'), 'rgb(157, 154, 147)');
    },
  },
  {
    name: 'story headline',
    run: async (page) => {
      assert.strictEqual((await page.textContent('#story h2.display', { timeout: 1000 })).trim(),
        'TV & Radio Host. Multimedia Personality. Durban.');
      assert((await style(page, '#story h2.display', 'font-family')).startsWith('"Inter Tight"'));
    },
  },
  {
    name: 'story headline words never break or overflow',
    run: async (page) => {
      for (const width of [320, 390, 640, 899, 900, 1100, 1440, 2560]) {
        await page.setViewportSize({ width, height: 900 });
        const bad = await page.$eval('#story h2.display', (h) => {
          const limit = h.getBoundingClientRect().right + 1;
          const out = [];
          for (const node of h.childNodes) {
            if (node.nodeType !== 3) continue;
            for (const m of node.textContent.matchAll(/\S+/g)) {
              const range = document.createRange();
              range.setStart(node, m.index);
              range.setEnd(node, m.index + m[0].length);
              const rects = range.getClientRects();
              if (rects.length !== 1 || rects[0].right > limit) out.push(m[0]);
            }
          }
          return out;
        });
        assert.deepStrictEqual(bad, [], `at ${width}px`);
      }
    },
  },
  {
    name: 'story chip photo is not repeated from a card',
    run: async (page) => {
      const chip = page.locator('#story .story-title img.chip');
      assert.strictEqual(await chip.getAttribute('src', { timeout: 1000 }), 'assets/gallery/04.webp');
      assert.strictEqual(await chip.getAttribute('alt'), '');
      assert.strictEqual(await page.locator('#jobs img[src="assets/gallery/04.webp"]').count(), 0);
    },
  },
  {
    name: 'story portrait',
    run: async (page) => {
      const img = page.locator('#story .frame img');
      assert((await img.getAttribute('src', { timeout: 1000 })).endsWith('assets/story.webp'));
      assert.strictEqual(await img.getAttribute('alt'),
        'Black and white portrait of Mereece with her hand across her face');
      await img.scrollIntoViewIfNeeded();
      const widths = await page.$$eval('img[src*="assets/story.webp"], img[src*="assets/gallery/"]',
        (els) => els.map((el) => el.getBoundingClientRect().width));
      assert(widths.every((w) => w > 0 && w <= 480), `photo widths ${widths}`);
      assert(await img.evaluate((el) => el.naturalWidth > 0), 'portrait did not load');
    },
  },
  {
    name: 'ticker',
    run: async (page) => {
      const ticker = page.locator('#story + .ticker + #jobs');
      assert.strictEqual(await ticker.count(), 1, 'no ticker between story and jobs');
      assert.strictEqual(await page.getAttribute('.ticker', 'aria-hidden'), 'true');
      const text = await page.textContent('.ticker');
      for (const s of ['TV Host', 'Radio Host', 'MC', 'Multimedia Personality']) {
        assert(text.includes(s), `ticker lacks ${s}`);
      }
      assert.notStrictEqual(await style(page, '.ticker-track', 'animation-name'), 'none');
      // the loop shifts by half the track, so each half must fill a wide screen
      const half = await page.$eval('.ticker-track', (el) => el.scrollWidth / 2);
      assert(half >= 2560, `half track ${half}px leaves a gap`);
    },
  },
  {
    name: 'ticker still under reduced motion',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      assert.strictEqual(await page.locator('.ticker-track').count(), 1);
      assert.strictEqual(await style(page, '.ticker-track', 'animation-name'), 'none');
    },
  },
  {
    name: 'burger readable',
    viewport: phone,
    run: async (page) => {
      await page.$eval('#story', (el) => el.scrollIntoView());
      await page.waitForTimeout(900);
      assert.strictEqual(await style(page, '#burger .bars i', 'background-color'), CREAM);
      assert.strictEqual(await style(page, '#burger', 'background-color'), GROUND);
    },
  },
];
