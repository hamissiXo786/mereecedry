const assert = require('assert');

const phone = { width: 390, height: 844 };
const touch = { hasTouch: true, isMobile: true };

const photo = (page, i) => page.locator('#gallery .photo').nth(i);
const hidden = (page) => page.$eval('#lightbox', (el) => el.hidden);
const caption = (page) => page.textContent('#lightbox .wall-label .title');
const count = (page) => page.textContent('#lightbox .wall-label .count');
const active = (page) => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
const captions = (page) => page.evaluate(() => window.MD_CONTENT.photos.map((p) => p.caption));

// f: 0 puts the room's top at the screen's top, 1 its bottom at the screen's bottom
const scrollRoom = async (page, f) => {
  await page.evaluate((f) => {
    const r = document.getElementById('gallery').getBoundingClientRect();
    scrollTo({ top: r.top + scrollY + f * (r.height - innerHeight), behavior: 'instant' });
  }, f);
  await page.waitForTimeout(250);
};
const offsets = (page) => page.$$eval('#gallery .photo', (els) =>
  els.map((el) => parseFloat((getComputedStyle(el).translate.split(' ')[1]) || 0)));
const opacities = async (page) => {
  await page.waitForTimeout(700);
  return page.$$eval('#gallery .photo', (els) => els.map((el) => +getComputedStyle(el).opacity));
};
const columns = (page) => page.$$eval('#gallery .photo', (els) => {
  const by = {};
  els.forEach((el) => (by[el.offsetLeft] = by[el.offsetLeft] || [])
    .push({ top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight }));
  return Object.keys(by).sort((a, b) => a - b).map((k) => by[k]);
});

module.exports = [
  {
    name: 'gallery label and credit',
    run: async (page) => {
      assert.strictEqual((await page.textContent('#gallery .room-label')).trim(), '(03) Gallery');
      assert((await page.locator('#gallery .gallery-credit a').boundingBox()).height >= 44);
    },
  },
  {
    name: 'gallery shows 14 photos with alt text, in reading order',
    run: async (page) => {
      const wanted = await page.evaluate(() => window.MD_CONTENT.photos.map((p) => [p.src, p.alt]));
      assert.strictEqual(wanted.length, 14);
      const got = await page.$$eval('#gallery button.photo img',
        (els) => els.map((el) => [el.getAttribute('src'), el.alt]));
      assert.deepStrictEqual(got, wanted);
      assert(got.every(([, alt]) => alt.length > 10));
      for (let i = 0; i < 14; i++) {
        await photo(page, i).scrollIntoViewIfNeeded();
        await photo(page, i).locator('img').evaluate((el) => el.decode());
      }
    },
  },
  {
    name: 'gallery size cap 480px and column counts',
    run: async (page) => {
      for (const [width, cols] of [[2560, 6], [1920, 5], [1799, 4], [1440, 4], [1100, 4],
        [1024, 3], [700, 3], [699, 2], [390, 2], [320, 2]]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(100);
        // object-fit: cover can paint wider than the box, so measure what is painted
        const widths = await page.$$eval('#gallery .photo img', (els) => els.map((el) =>
          Math.max(el.offsetWidth, el.offsetHeight * 345 / 463)));
        assert(widths.every((w) => w > 0 && w <= 480.5), `at ${width}: ${widths.map(Math.round)}`);
        assert.strictEqual((await columns(page)).length, cols, `columns at ${width}`);
        const edges = await page.$$eval('#gallery .photo', (els) => [
          Math.min(...els.map((el) => el.offsetLeft)),
          Math.max(...els.map((el) => el.offsetLeft + el.offsetWidth)), innerWidth]);
        assert(edges[0] === 0 && Math.abs(edges[1] - width) <= 16, `not edge to edge: ${edges}`);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert(over <= 0, `sideways scroll at ${width}: ${over}`);
      }
    },
  },
  {
    name: 'gallery title fits the screen at full swell',
    run: async (page) => {
      for (const width of [320, 390, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const r = await page.$eval('#gallery .gallery-title', (t) => {
          t.querySelectorAll('.l').forEach((l) => l.style.setProperty('--w', 104));
          return t.getBoundingClientRect().toJSON();
        });
        assert(r.left >= 0 && r.right <= width && r.width > width * 0.7, `at ${width}: ${r.left}-${r.right}`);
      }
    },
  },
  {
    name: 'gallery columns drift in opposite directions',
    run: async (page) => {
      await scrollRoom(page, 0);
      const a = await offsets(page);
      await scrollRoom(page, 1);
      const b = await offsets(page);
      const moved = [0, 1, 2, 3].map((c) => Math.sign(b[c] - a[c]));
      assert.deepStrictEqual(moved, [-1, 1, -1, 1]);
      assert(b.every((y) => Math.abs(y) <= 900 * 0.12 + 1), `${b}`);
    },
  },
  ...[{ width: 1440, height: 900 }, { width: 768, height: 1024 }, phone, { width: 1280, height: 640 }]
    .map((viewport) => ({
      name: `gallery drift never overlaps the next room or leaves a gap ${viewport.width}`,
      viewport,
      run: async (page) => {
        const cols = await columns(page);
        cols.forEach((col) => col.slice(1).forEach((t, i) =>
          assert(Math.abs(t.top - col[i].bottom - 12) <= 2, `gap in a column: ${t.top - col[i].bottom}`)));
        const ends = cols.map((col) => col[col.length - 1].bottom);
        const spread = Math.max(...ends) - Math.min(...ends);
        assert(spread <= Math.max(...ends) * 0.08, `bottom too ragged: ${ends}`);
        // sweep from the room entering to the room leaving
        const [top, height] = await page.$eval('#gallery', (el) =>
          [el.getBoundingClientRect().top + scrollY, el.offsetHeight]);
        for (let y = top - viewport.height; y <= top + height; y += viewport.height / 3) {
          await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y);
          await page.waitForTimeout(80);
          const over = await page.$eval('#gallery', (room) => {
            const end = room.getBoundingClientRect().bottom;
            return Math.max(...[...room.querySelectorAll('.photo')]
              .map((el) => el.getBoundingClientRect().bottom - end));
          });
          assert(over <= 0.5, `overlaps the next room by ${over} at ${y}`);
        }
      },
    })),
  {
    name: 'gallery dims the others on hover',
    run: async (page) => {
      await scrollRoom(page, 0.5);
      // an on-screen photo
      const i = await page.$$eval('#gallery .photo', (els) => els.findIndex((el) => {
        const r = el.getBoundingClientRect();
        return r.top + r.height / 2 > 100 && r.top + r.height / 2 < innerHeight - 50;
      }));
      await photo(page, i).hover();
      const o = await opacities(page);
      assert(o.every((v, n) => v === (n === i ? 1 : 0.35)), `${o}`);
      const [scale, tag, bg] = await photo(page, i).evaluate((el) => [
        getComputedStyle(el.querySelector('img')).transform,
        getComputedStyle(el.querySelector('.cap')).opacity,
        getComputedStyle(el.querySelector('.cap')).backgroundColor]);
      assert.deepStrictEqual([scale, tag, bg], ['matrix(1.04, 0, 0, 1.04, 0, 0)', '1', 'rgb(238, 122, 58)']);
    },
  },
  {
    name: 'gallery dims the others on keyboard focus',
    run: async (page) => {
      await photo(page, 0).focus();
      await page.keyboard.press('Tab');
      const o = await opacities(page);
      assert(o.every((v, n) => v === (n === 1 ? 1 : 0.35)), `${o}`);
      assert.strictEqual(await photo(page, 1).locator('.cap').evaluate((el) => getComputedStyle(el).opacity), '1');
    },
  },
  {
    name: 'gallery captions show on touch',
    viewport: phone,
    context: touch,
    run: async (page) => {
      const wanted = await captions(page);
      for (let i = 0; i < 14; i++) {
        await photo(page, i).scrollIntoViewIfNeeded();
        const cap = photo(page, i).locator('.cap');
        await cap.waitFor({ state: 'visible' });
        assert.strictEqual(await cap.textContent(), wanted[i]);
        const [opacity, below, size] = await cap.evaluate((el) => [getComputedStyle(el).opacity,
          el.getBoundingClientRect().top >= el.previousSibling.getBoundingClientRect().bottom - 1,
          parseFloat(getComputedStyle(el).fontSize)]);
        assert(opacity === '1' && below && size >= 14, `caption ${i}: ${opacity} ${below} ${size}`);
      }
    },
  },
  {
    name: 'gallery still and complete under reduced motion',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      for (const f of [0, 0.5, 1]) {
        await scrollRoom(page, f);
        assert((await offsets(page)).every((y) => y === 0), 'drifting');
      }
      const clips = await page.$$eval('#gallery .clip', (els) => els.map((el) => getComputedStyle(el).clipPath));
      assert(clips.length === 14 && clips.every((c) => c === 'none'), `${clips}`);
      await scrollRoom(page, 0);
      await photo(page, 0).hover();
      await page.waitForTimeout(300);
      assert.strictEqual(await photo(page, 0).locator('img').evaluate((el) => getComputedStyle(el).transform), 'none');
    },
  },
  {
    name: 'lightbox opens from the keyboard, wraps, counts and returns focus',
    run: async (page) => {
      const names = await captions(page);
      await photo(page, 0).focus();
      await page.keyboard.press('Enter');
      assert(await page.locator('#lightbox').isVisible(), 'not visible');
      assert.strictEqual(await caption(page), names[0]);
      assert.strictEqual(await count(page), '1 of 14');
      assert.strictEqual(await active(page), 'Close viewer');
      assert.strictEqual(await page.evaluate(() => document.body.style.overflow), 'hidden');
      await page.keyboard.press('ArrowLeft');
      assert.strictEqual(await caption(page), names[13]);
      assert.strictEqual(await count(page), '14 of 14');
      await page.keyboard.press('ArrowRight');
      assert.strictEqual(await caption(page), names[0]);
      await page.keyboard.press('Escape');
      assert(await hidden(page), 'still open');
      assert(!(await page.locator('#lightbox').isVisible()), 'still displayed');
      assert(await photo(page, 0).evaluate((el) => el === document.activeElement), 'focus not returned');
      assert.strictEqual(await page.evaluate(() => document.body.style.overflow), '');
      assert.strictEqual(await page.getAttribute('#lightbox .wall-label', 'aria-live'), 'polite');
    },
  },
  {
    name: 'lightbox leaves modified arrows to the browser',
    run: async (page) => {
      await page.evaluate(() => openLightbox(0));
      const swallowed = await page.evaluate(() =>
        ['altKey', 'metaKey', 'ctrlKey'].flatMap((mod) => ['ArrowLeft', 'ArrowRight'].map((key) => {
          const e = new KeyboardEvent('keydown', { key, [mod]: true, bubbles: true, cancelable: true });
          document.body.dispatchEvent(e);
          return e.defaultPrevented;
        })));
      assert.deepStrictEqual(swallowed, Array(6).fill(false));
      assert.strictEqual(await count(page), '1 of 14');
    },
  },
  {
    name: 'lightbox buttons work and keep focus inside',
    run: async (page) => {
      await page.evaluate(() => openLightbox(0));
      await page.click('#lightbox [aria-label="Next photo"]');
      assert.strictEqual(await count(page), '2 of 14');
      await page.click('#lightbox [aria-label="Previous photo"]');
      assert.strictEqual(await count(page), '1 of 14');
      for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
        await page.keyboard.press(key);
        assert(await page.evaluate(() => !!document.activeElement.closest('#lightbox')), `focus left on ${key}`);
      }
      assert((await page.locator('#lightbox img').boundingBox()).width <= 480.5);
      await page.click('#lightbox [aria-label="Close viewer"]');
      assert(await hidden(page));
    },
  },
  {
    name: 'lightbox covers the menus on phone',
    viewport: phone,
    context: touch,
    run: async (page) => {
      await scrollRoom(page, 0.5);
      await page.evaluate(() => openLightbox(0));
      const onTop = await page.$eval('#burger', (el) => {
        const r = el.getBoundingClientRect();
        return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('#lightbox');
      });
      assert(onTop, 'burger sits over the lightbox');
      for (const name of ['Close viewer', 'Previous photo', 'Next photo']) {
        const b = await page.locator(`#lightbox [aria-label="${name}"]`).boundingBox();
        assert(b.x >= 16 && b.x + b.width <= 374 && b.y >= 0 && b.y + b.height <= 844 && b.height >= 44,
          `${name} off the gutter: ${JSON.stringify(b)}`);
      }
    },
  },
];
