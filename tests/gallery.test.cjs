const assert = require('assert');

const phone = { width: 390, height: 844 };

const photos = [1, 2, 3].map((n) => ({
  src: 'assets/bg.webp',
  alt: `Test photo ${n}`,
  caption: `Caption ${n}`,
  place: `Place ${n}`,
  year: `Year ${n}`,
}));

const inject = (page, list = photos) =>
  page.evaluate((p) => renderGallery(p, document.querySelector('#gallery .hang')), list);

const hidden = (page) => page.$eval('#lightbox', (el) => el.hidden);
const caption = (page) => page.textContent('#lightbox .wall-label .title');
const plateBtn = (page, i) => page.locator('#gallery .plate-btn').nth(i);
const active = (page) =>
  page.evaluate(() => document.activeElement.getAttribute('aria-label'));

module.exports = [
  {
    name: 'gallery label',
    run: async (page) => {
      assert.strictEqual((await page.textContent('#gallery .room-label')).trim(), 'Room III — Gallery');
    },
  },
  {
    name: 'placeholders are not clickable',
    run: async (page) => {
      const items = page.locator('#gallery .frame .placeholder');
      assert.strictEqual(await items.count(), 4);
      assert.deepStrictEqual(await page.locator('#gallery .wall-label').allTextContents(),
        ['Plate 02', 'Plate 03', 'Plate 04', 'Plate 05']);
      for (const t of await items.allTextContents()) assert.strictEqual(t.trim(), 'Photo to come');
      assert.strictEqual(await page.locator('#gallery .plate-btn').count(), 0);
      assert.strictEqual(await page.locator('#gallery button').count(), 0);
      await items.first().click();
      assert(await hidden(page), 'lightbox opened from a placeholder');
      assert(!(await page.locator('#lightbox').isVisible()));
    },
  },
  {
    name: 'empty hang leaves no frame alone on its last row',
    run: async (page) => {
      for (const width of [1440, 900, 700]) {
        await page.setViewportSize({ width, height: 900 });
        // offsetTop ignores the reveal transform
        const works = await page.$$eval('#gallery .hang > *', (els) =>
          els.map((el) => ({ top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight })));
        const last = works.reduce((a, b) => (b.top > a.top ? b : a));
        assert(works.some((w) => w !== last && w.bottom > last.top && w.top < last.bottom),
          `orphan at ${width}px: ${JSON.stringify(works)}`);
      }
    },
  },
  {
    name: 'plates numbered from 02',
    run: async (page) => {
      await inject(page);
      const plates = await page.locator('#gallery .plate-btn .wall-label .plate').allTextContents();
      assert.deepStrictEqual(plates, ['Plate 02', 'Plate 03', 'Plate 04']);
      assert.strictEqual(await page.locator('#gallery .placeholder').count(), 0);
      assert.strictEqual(await page.locator('#gallery .plate-btn .frame img[loading="lazy"]').count(), 3);
    },
  },
  {
    name: 'gallery labels invent nothing for missing fields',
    run: async (page) => {
      await inject(page, [{ src: 'assets/bg.webp' }]);
      const label = page.locator('#gallery .plate-btn .wall-label');
      assert.deepStrictEqual(await label.locator('span').allTextContents(),
        ['Plate 02', 'Caption to come', 'Place to come', 'Year to confirm']);
      assert.strictEqual(await label.locator('.to-add').count(), 3);
      await plateBtn(page, 0).click();
      assert.strictEqual(await caption(page), 'Caption to come');
    },
  },
  {
    name: 'lightbox opens and closes with focus return',
    run: async (page) => {
      await inject(page);
      await plateBtn(page, 1).click();
      assert(await page.locator('#lightbox').isVisible(), 'not visible');
      assert.strictEqual(await caption(page), 'Caption 2');
      assert.strictEqual(await page.getAttribute('#lightbox img', 'alt'), 'Test photo 2');
      assert.strictEqual(await active(page), 'Close viewer');
      assert.strictEqual(await page.evaluate(() => document.body.style.overflow), 'hidden');
      await page.keyboard.press('Escape');
      assert(await hidden(page), 'still open');
      assert(!(await page.locator('#lightbox').isVisible()), 'still displayed');
      assert(await plateBtn(page, 1).evaluate((el) => el === document.activeElement), 'focus not returned');
      assert.strictEqual(await page.evaluate(() => document.body.style.overflow), '');
    },
  },
  {
    name: 'lightbox wraps',
    run: async (page) => {
      await inject(page);
      await plateBtn(page, 2).click();
      await page.keyboard.press('ArrowRight');
      assert.strictEqual(await caption(page), 'Caption 1');
      await page.keyboard.press('ArrowLeft');
      assert.strictEqual(await caption(page), 'Caption 3');
    },
  },
  {
    name: 'lightbox leaves modified arrows to the browser',
    run: async (page) => {
      await inject(page);
      await plateBtn(page, 0).click();
      const swallowed = await page.evaluate(() =>
        ['altKey', 'metaKey', 'ctrlKey'].flatMap((mod) => ['ArrowLeft', 'ArrowRight'].map((key) => {
          const e = new KeyboardEvent('keydown', { key, [mod]: true, bubbles: true, cancelable: true });
          document.body.dispatchEvent(e);
          return e.defaultPrevented;
        })));
      assert.deepStrictEqual(swallowed, Array(6).fill(false));
      assert.strictEqual(await caption(page), 'Caption 1');
    },
  },
  {
    name: 'lightbox buttons work and keep focus inside',
    run: async (page) => {
      await inject(page);
      await plateBtn(page, 0).click();
      await page.click('#lightbox [aria-label="Next photo"]');
      assert.strictEqual(await caption(page), 'Caption 2');
      await page.click('#lightbox [aria-label="Previous photo"]');
      assert.strictEqual(await caption(page), 'Caption 1');
      for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
        await page.keyboard.press(key);
        const inside = await page.evaluate(() => !!document.activeElement.closest('#lightbox'));
        assert(inside, `focus left the lightbox on ${key}`);
      }
      await page.click('#lightbox [aria-label="Close viewer"]');
      assert(await hidden(page));
    },
  },
  {
    name: 'lightbox covers the burger on phone',
    viewport: phone,
    run: async (page) => {
      await inject(page);
      await plateBtn(page, 0).click();
      const onTop = await page.$eval('#burger', (el) => {
        const r = el.getBoundingClientRect();
        return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('#lightbox');
      });
      assert(onTop, 'burger sits over the lightbox');
      for (const name of ['Close viewer', 'Previous photo', 'Next photo']) {
        const box = await page.locator(`#lightbox [aria-label="${name}"]`).boundingBox();
        assert(box.x >= 16 && box.x + box.width <= 374 && box.y >= 0 && box.y + box.height <= 844,
          `${name} off the gutter: ${JSON.stringify(box)}`);
      }
      await page.click('#lightbox [aria-label="Close viewer"]');
      assert(await hidden(page));
    },
  },
  {
    name: 'gallery fits the phone',
    viewport: phone,
    run: async (page) => {
      for (const list of [[], photos]) {
        await inject(page, list);
        const boxes = await page.$$eval('#gallery .frame', (els) =>
          els.map((el) => el.getBoundingClientRect().toJSON()));
        assert(boxes.every((b) => b.left >= 16 && b.right <= 374), 'frame inside the gutter');
        if (list.length) {
          assert(boxes.every((b, i) => !i || b.top > boxes[i - 1].bottom), 'photos not in a single column');
        } else {
          for (const [a, b] of [[0, 1], [2, 3]]) {
            assert(boxes[a].top === boxes[b].top && boxes[b].left > boxes[a].right,
              'placeholders not hung 2-up');
          }
          assert(boxes[2].top > Math.max(boxes[0].bottom, boxes[1].bottom), 'second pair overlaps the first');
        }
      }
    },
  },
  {
    name: 'gallery hover scales the image',
    run: async (page) => {
      await inject(page);
      await plateBtn(page, 0).hover();
      await page.waitForTimeout(900);
      const t = await page.$eval('#gallery .plate-btn img', (el) => getComputedStyle(el).transform);
      assert.strictEqual(t, 'matrix(1.03, 0, 0, 1.03, 0, 0)');
    },
  },
  {
    name: 'gallery hover still under reduced motion',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      await inject(page);
      await plateBtn(page, 0).hover();
      await page.waitForTimeout(900);
      const t = await page.$eval('#gallery .plate-btn img', (el) => getComputedStyle(el).transform);
      assert.strictEqual(t, 'none');
    },
  },
];
