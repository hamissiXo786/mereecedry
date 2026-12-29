const assert = require('assert');

const phone = { width: 390, height: 844 };

const photos = [1, 2, 3].map((n) => ({
  src: 'assets/bg.webp',
  alt: `Test photo ${n}`,
  caption: `Caption ${n}`,
  place: `Place ${n}`,
  year: `Year ${n}`,
}));

// her photos, in order, as [alt, caption]
const hers = [
  ['Mereece holding a microphone at an event, in a black and white floral dress', 'At the mic'],
  ['Mereece speaking into a studio microphone at a radio desk', 'In the studio'],
  ['Mereece interviewing a performer with a handheld microphone', 'Interview'],
  ['Mereece at a studio desk with a microphone', 'Studio session'],
  ['Mereece speaking to a room in front of framed artworks', 'Speaking'],
  ['Mereece with a woman holding a framed certificate', 'Event'],
  ['Mereece posing at a media wall', 'Media wall'],
  ['Portrait of Mereece laughing, in an orange top', 'Portrait'],
  ['Mereece in profile, in a rust orange dress', 'Profile'],
  ['Mereece smiling through green leaves', 'Through the leaves'],
  ['Portrait of Mereece with her eyes closed', 'Stillness'],
  ['Mereece in a pink dress under a pink arch at an outdoor event', 'Pink arch'],
];
const file = (i) => `assets/gallery/${String(i + 1).padStart(2, '0')}.webp`;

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
      assert.strictEqual((await page.textContent('#gallery .room-label')).trim(), '(03) Gallery');
    },
  },
  {
    name: 'placeholders are not clickable',
    run: async (page) => {
      await inject(page, []);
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
      await inject(page, []);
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
    name: 'gallery shows her photos',
    run: async (page) => {
      const buttons = page.locator('#gallery button.plate-btn');
      assert.strictEqual(await buttons.count(), 12);
      assert.strictEqual(await page.locator('#gallery .placeholder').count(), 0);
      const imgs = await page.$$eval('#gallery .plate-btn img',
        (els) => els.map((el) => [el.getAttribute('src'), el.alt]));
      assert.deepStrictEqual(imgs, hers.map(([alt], i) => [file(i), alt]));
      for (let i = 0; i < 12; i++) {
        await buttons.nth(i).scrollIntoViewIfNeeded();
        await buttons.nth(i).locator('img').evaluate((el) => el.decode());
      }
    },
  },
  {
    name: 'real labels omit unknowns',
    run: async (page) => {
      const labels = await page.$$eval('#gallery .plate-btn .wall-label',
        (els) => els.map((el) => [...el.children].map((c) => c.textContent)));
      assert.deepStrictEqual(labels, hers.map(([, caption], i) =>
        [`Plate ${String(i + 2).padStart(2, '0')}`, caption, 'Instagram, @me_reecedry']));
      await plateBtn(page, 0).click();
      const open = await page.textContent('#lightbox .wall-label');
      assert(!/to (come|confirm|add)/i.test(open), open);
      assert(open.includes('Instagram, @me_reecedry'), open);
    },
  },
  {
    name: 'gallery labels invent nothing for missing fields',
    run: async (page) => {
      await inject(page, [{ src: 'assets/bg.webp' }]);
      const label = page.locator('#gallery .plate-btn .wall-label');
      assert.deepStrictEqual(await label.locator('span').allTextContents(), ['Plate 02']);
    },
  },
  {
    name: 'photo size cap',
    run: async (page) => {
      for (const width of [2560, 1440, 1100, 900, 899, 600, 599]) {
        await page.setViewportSize({ width, height: 900 });
        const widths = await page.$$eval('#gallery img', (els) => els.map((el) => el.offsetWidth));
        assert.strictEqual(widths.length, 12);
        assert(widths.every((w) => w > 0 && w <= (width === 1440 ? 420 : 480)), `at ${width}: ${widths}`);
      }
    },
  },
  {
    name: 'her photos open from the keyboard and wrap',
    run: async (page) => {
      await plateBtn(page, 0).focus();
      await page.keyboard.press('Enter');
      assert.strictEqual(await caption(page), 'At the mic');
      assert.strictEqual(await active(page), 'Close viewer');
      await page.keyboard.press('ArrowLeft');
      assert.strictEqual(await caption(page), 'Pink arch');
      await page.keyboard.press('ArrowRight');
      assert.strictEqual(await caption(page), 'At the mic');
      await page.keyboard.press('Escape');
      assert(await hidden(page), 'still open');
      assert(await plateBtn(page, 0).evaluate((el) => el === document.activeElement), 'focus not returned');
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
        // offsets ignore the reveal transform
        const boxes = await page.$$eval('#gallery .frame', (els) => els.map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, top: el.offsetTop + el.parentNode.offsetTop,
            bottom: el.offsetTop + el.parentNode.offsetTop + el.offsetHeight };
        }));
        assert(boxes.every((b) => b.left >= 16 && b.right <= 374), 'frame inside the gutter');
        for (const [a, b] of list.length ? [[0, 1]] : [[0, 1], [2, 3]]) {
          assert(boxes[a].top === boxes[b].top && boxes[b].left - boxes[a].right >= 16,
            'frames not hung 2-up');
        }
        assert(boxes[2].top > Math.max(boxes[0].bottom, boxes[1].bottom), 'second row overlaps the first');
        const scroll = await page.evaluate(() => document.documentElement.scrollWidth);
        assert(scroll <= 390, `scrollWidth ${scroll}`);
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
      const [line, colour] = await page.$eval('#gallery .plate-btn .title', (el) =>
        [getComputedStyle(el).textDecorationLine, getComputedStyle(el).textDecorationColor]);
      assert.deepStrictEqual([line, colour], ['underline', 'rgb(238, 122, 58)']);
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
