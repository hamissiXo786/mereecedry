const assert = require('assert');

const INSTAGRAM = 'https://www.instagram.com/me_reecedry/';
const text = async (page, sel) => (await page.textContent(sel)).trim();
const setEmail = (page, email) =>
  page.evaluate((e) => { MD_CONTENT.email = e; renderContact(); }, email);
const toMessage = async (page) => {
  await page.$eval('#message', (el) => el.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(700);
};

// Headings, copy, links and pictures of the four rooms that a reader cannot see.
const unseen = (page) => page.evaluate(() => {
  const out = [];
  document.querySelectorAll('section :is(h2, h3, p, a, img)').forEach((el) => {
    if (el.closest('[hidden], .visually-hidden, .email:empty')) return;
    const box = el.getBoundingClientRect();
    let shown = box.width > 0 && box.height > 0;
    for (let n = el; n; n = n.parentElement) {
      const css = getComputedStyle(n);
      if (css.visibility === 'hidden' || Number(css.opacity) < 0.99 ||
          /inset\((?!0(px|%)?[ )])/.test(css.clipPath)) shown = false;
    }
    if (!shown) out.push(el.tagName + '.' + el.className + ' in #' + el.closest('section').id);
  });
  return out;
});

module.exports = [
  {
    name: 'message copy, nothing left to fill in',
    run: async (page) => {
      assert.strictEqual(await text(page, '#message p.room-label'), '(04) Message');
      assert.strictEqual((await text(page, '#message h2')).replace(/\s+/g, ' '), 'Book Mereece.');
      assert.strictEqual(await text(page, '#message .message-sub'), 'For radio, television and live events.');
      assert.strictEqual(await text(page, '#message .handle'), '@me_reecedry');
      assert.strictEqual(await text(page, '#message .closing'), 'Mereece Dry — 2026');
    },
  },
  {
    name: 'message button opens Instagram in a new tab, meter hidden from readers',
    run: async (page) => {
      const cta = page.locator('#message a.cta');
      assert.strictEqual(await cta.getAttribute('href'), INSTAGRAM);
      assert.strictEqual(await cta.getAttribute('target'), '_blank');
      assert.strictEqual(await cta.getAttribute('rel'), 'noopener');
      assert.strictEqual((await cta.textContent()).trim(), 'Message her on Instagram');
      assert.strictEqual(await page.getAttribute('#message .cta-levels', 'aria-hidden'), 'true');
      assert((await cta.boundingBox()).height >= 72, 'button too low');
      await toMessage(page);
      await cta.hover();
      await page.waitForTimeout(1000);
      const bars = await page.$$eval('#message .cta-levels i', (els) => els.map((el) =>
        el.getBoundingClientRect().height / el.parentNode.getBoundingClientRect().height));
      assert(bars.every((h) => h > 0.65), `bars do not clear the words: ${Math.min(...bars)}`);
    },
  },
  {
    name: 'every Instagram link opens in a new tab with rel=noopener',
    run: async (page) => {
      const bad = await page.$$eval('a[href*="instagram.com"]', (as) =>
        as.filter((a) => a.target !== '_blank' || a.rel !== 'noopener').length);
      assert.strictEqual(bad, 0);
    },
  },
  {
    name: 'email hidden while empty, shown with a working Copy when set',
    context: { permissions: [] },
    run: async (page) => {
      const row = page.locator('#message .email');
      assert(await row.isHidden(), 'empty email row shown');
      assert.strictEqual(await page.locator('#message .copy').count(), 0);
      await setEmail(page, 'test@example.com');
      assert(await row.isVisible());
      assert.strictEqual(await text(page, '#message .address'), 'test@example.com');
      assert((await page.locator('#message .copy').boundingBox()).height >= 44);
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async (t) => { window.copied = t; } },
      }));
      await page.click('#message .copy');
      assert.strictEqual(await page.evaluate(() => window.copied), 'test@example.com');
      assert.strictEqual(await text(page, '#message .copy'), 'Copied');
      await page.waitForTimeout(2200);
      assert.strictEqual(await text(page, '#message .copy'), 'Copy');
      await setEmail(page, '');
      assert(await row.isHidden());
    },
  },
  {
    name: 'copy falls back to selecting the address',
    run: async (page) => {
      await setEmail(page, 'test@example.com');
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: undefined,
      }));
      await page.click('#message .copy');
      assert.strictEqual(await page.evaluate(() => String(getSelection())), 'test@example.com');
    },
  },
  {
    name: 'message display type fits 320 to 1920 and leaves her face clear',
    run: async (page) => {
      await setEmail(page, 'bookings.and.enquiries@mereecedry-example.co.za');
      await page.evaluate(() => document.fonts.ready);
      for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [900, 700], [1024, 768], [1100, 800],
        [1280, 640], [1440, 900], [1920, 1080]]) {
        await page.setViewportSize({ width, height });
        await toMessage(page);
        const bad = await page.evaluate(() => {
          const room = document.querySelector('#message');
          // widest the letters can swell
          room.querySelectorAll('h2 .l').forEach((l) => l.style.setProperty('--w', 88));
          const img = room.querySelector('.message-art img').getBoundingClientRect();
          // where eyes, nose and mouth sit in the halftone
          const face = { left: img.left + img.width * 0.35, right: img.left + img.width * 0.69,
            top: img.top + img.height * 0.3, bottom: img.top + img.height * 0.68 };
          const out = [];
          for (const sel of ['h2 .word', '.message-sub', '.cta', '.handle', '.email']) {
            room.querySelectorAll(sel).forEach((el) => {
              const r = el.getBoundingClientRect();
              if (r.left < 0 || r.right > room.clientWidth) out.push(sel + ' off the side');
              const range = document.createRange();
              range.selectNodeContents(el);
              const ink = sel === '.cta' ? r : range.getBoundingClientRect();
              if (ink.left < face.right && ink.right > face.left &&
                  ink.top < face.bottom && ink.bottom > face.top) out.push(sel + ' covers her face');
            });
          }
          return out;
        });
        assert.deepStrictEqual(bad, [], `at ${width}x${height}`);
      }
    },
  },
  {
    name: 'booking fits a 1280x640 screen',
    viewport: { width: 1280, height: 640 },
    run: async (page) => {
      await toMessage(page);
      const label = await page.locator('#message .room-label').boundingBox();
      const handle = await page.locator('#message .handle').boundingBox();
      const bar = await page.locator('#topbar').boundingBox();
      assert(label.y >= bar.y + bar.height, 'label under the bar');
      assert(handle.y + handle.height <= 640, `handle ends at ${handle.y + handle.height}`);
    },
  },
  {
    name: 'whole page has no sideways scroll',
    run: async (page) => {
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        await page.waitForTimeout(300);
        for (let i = 0; i <= 8; i++) {
          await page.evaluate((f) => scrollTo({ top: document.body.scrollHeight * f, behavior: 'instant' }), i / 8);
          await page.waitForTimeout(150);
          const over = await page.evaluate(() =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth);
          assert(over <= 0, `${over}px over at ${width}px, step ${i}`);
        }
      }
    },
  },
  {
    name: 'all rooms visible without JavaScript',
    context: { javaScriptEnabled: false },
    run: async (page) => {
      assert.deepStrictEqual(await unseen(page), []);
    },
  },
  {
    name: 'all rooms visible and still under reduced motion',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      // lazy pictures have no size until they are near
      await page.$$eval('section img', (imgs) => Promise.all(imgs.map((img) => {
        img.loading = 'eager';
        return img.decode().catch(() => {});
      })));
      assert.deepStrictEqual(await unseen(page), []);
      await toMessage(page);
      const moving = await page.$$eval('#message *', (els) => els.filter((el) =>
        el.getAnimations().some((a) => a.playState === 'running') || el.style.transform).length);
      assert.strictEqual(moving, 0);
    },
  },
];
