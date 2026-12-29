const assert = require('assert');

const phone = { width: 390, height: 844 };
const text = async (page, sel) => (await page.textContent(sel)).trim();
const opacities = (page, sel = '.reveal') =>
  page.$$eval(sel, (els) => els.map((el) => getComputedStyle(el).opacity));
const setEmail = (page, email) =>
  page.evaluate((e) => { MD_CONTENT.email = e; renderContact(); }, email);

module.exports = [
  {
    name: 'message content',
    run: async (page) => {
      assert.strictEqual(await text(page, '#message .room-label'), '(04) Message');
      assert.deepStrictEqual(await page.locator('#message .contact dt').allTextContents(),
        ['Email', 'Based in']);
      assert.strictEqual((await page.locator('#message .contact dd').nth(1).textContent()).trim(),
        'Durban, South Africa');
      assert.strictEqual(await text(page, '#message .closing'), 'Mereece Dry — 2026');
    },
  },
  {
    name: 'book line',
    run: async (page) => {
      assert.strictEqual(await text(page, '#message h2.display'), 'Book Mereece.');
      assert((await page.locator('#message p').allTextContents())
        .map((t) => t.trim()).includes('For radio, television and live events.'));
    },
  },
  {
    name: 'handle',
    run: async (page) => {
      const link = page.locator('#message a.handle');
      assert.strictEqual((await link.textContent()).trim(), '@me_reecedry');
      assert.strictEqual(await link.getAttribute('href'), 'https://www.instagram.com/me_reecedry/');
      assert.strictEqual(await link.getAttribute('target'), '_blank');
      assert.strictEqual(await link.getAttribute('rel'), 'noopener');
      assert.strictEqual(await link.evaluate((el) => getComputedStyle(el).color), 'rgb(238, 122, 58)');
    },
  },
  {
    name: 'message display type fits narrow phones',
    viewport: { width: 320, height: 640 },
    run: async (page) => {
      for (const sel of ['#message h2.display', '#message a.handle']) {
        const fit = await page.locator(sel).evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return { right: range.getBoundingClientRect().right,
            edge: el.closest('section').clientWidth - 16,
            lines: range.getClientRects().length };
        });
        assert(fit.right <= fit.edge, `${sel} reaches ${fit.right}`);
        if (sel.includes('handle')) assert.strictEqual(fit.lines, 1, 'handle broke apart');
      }
    },
  },
  {
    name: 'rooms stay still under reduced motion',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      const moving = await page.evaluate(() => {
        const all = document.querySelectorAll(['#story', '#jobs', '#gallery', '#message', '.ticker']
          .map((s) => `${s}, ${s} *`).join(', '));
        return [...all].filter((el) => {
          const css = getComputedStyle(el);
          return css.transitionDuration.split(',').some((d) => parseFloat(d) > 0) ||
            el.getAnimations().some((a) => a.playState === 'running');
        }).map((el) => el.tagName + '.' + el.className);
      });
      assert.deepStrictEqual(moving, []);
    },
  },
  {
    name: 'email placeholder has no copy button',
    run: async (page) => {
      assert((await page.textContent('#message .contact')).includes('Email to add'));
      assert.strictEqual(await page.locator('#message .copy').count(), 0);
    },
  },
  {
    name: 'copy button when email set',
    context: { permissions: [] },
    run: async (page) => {
      await setEmail(page, 'test@example.com');
      assert.strictEqual(await text(page, '#message .address'), 'test@example.com');
      assert(await page.locator('#message .address').isVisible());
      assert.strictEqual(await page.locator('#message .copy').count(), 1);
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
      assert.strictEqual(await page.locator('#message .copy').count(), 0);
      assert((await page.textContent('#message .contact')).includes('Email to add'));
    },
  },
  {
    name: 'copy falls back to selecting the address',
    run: async (page) => {
      await setEmail(page, 'test@example.com');
      for (const value of [{ writeText: () => Promise.reject(new Error('no')) }, 'none']) {
        await page.evaluate((mode) => {
          getSelection().removeAllRanges();
          Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: mode === 'none' ? undefined : { writeText: () => Promise.reject(new Error('no')) },
          });
        }, value === 'none' ? 'none' : 'reject');
        await page.click('#message .copy');
        await page.waitForTimeout(100);
        assert.strictEqual(await page.evaluate(() => String(getSelection())), 'test@example.com');
        assert.strictEqual(await text(page, '#message .copy'), 'Copy');
      }
    },
  },
  {
    name: 'no horizontal overflow on phone',
    viewport: phone,
    run: async (page) => {
      await setEmail(page, 'bookings.and.enquiries@mereecedry-example.co.za');
      for (let i = 1; i <= 10; i++) {
        await page.evaluate((f) => window.scrollTo(0, document.body.scrollHeight * f), i / 10);
        await page.waitForTimeout(200);
      }
      const [scroll, inner] = await page.evaluate(() =>
        [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      assert(scroll <= inner, `scrollWidth ${scroll} > ${inner}`);
    },
  },
  {
    name: 'reduced motion shows all sections',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      for (const id of ['story', 'jobs', 'gallery', 'message']) {
        const all = await opacities(page, `#${id} .reveal`);
        assert(all.length > 1, `no .reveal in #${id}`);
        assert(all.every((o) => o === '1'), `hidden content in #${id}`);
      }
    },
  },
  {
    name: 'content visible without JavaScript',
    context: { javaScriptEnabled: false },
    run: async (page) => {
      assert((await opacities(page)).every((o) => o === '1'), 'hidden content');
      assert((await page.textContent('#message .contact')).includes('Email to add'));
    },
  },
  {
    name: 'unscrolled rooms print',
    run: async (page) => {
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(1200);
      assert((await opacities(page)).every((o) => o === '1'), 'blank content in print');
    },
  },
  {
    name: 'reveal shows on scroll',
    run: async (page) => {
      const first = page.locator('#jobs .reveal').first();
      assert.strictEqual(await first.evaluate((el) => getComputedStyle(el).opacity), '0.001');
      await first.evaluate((el) => el.scrollIntoView());
      await page.waitForTimeout(1200);
      assert(await first.evaluate((el) => el.classList.contains('is-in')), 'not revealed');
      assert.strictEqual(await first.evaluate((el) => getComputedStyle(el).opacity), '1');
    },
  },
  {
    name: 'reveal covers rendered gallery items and anything in view',
    run: async (page) => {
      assert.strictEqual(await page.locator('#gallery .hang > .reveal').count(), 12);
      // put the hang's top 60px above the viewport bottom, then render a fresh
      // item there: its first observer report is of a sliver under 15%
      await page.$eval('#gallery .hang', (el) => window.scrollTo({
        top: el.getBoundingClientRect().top + scrollY - innerHeight + 60,
        behavior: 'instant',
      }));
      const start = await page.evaluate(() => {
        renderGallery([{ src: 'assets/bg.webp' }], document.querySelector('#gallery .hang'));
        const box = document.querySelector('#gallery .hang > .reveal').getBoundingClientRect();
        return { visible: innerHeight - box.top, height: box.height, y: scrollY };
      });
      assert(start.visible > 0 && start.visible < 0.15 * start.height,
        `not a sliver: ${start.visible}px of ${start.height}px`);
      await page.waitForTimeout(1200);
      assert.strictEqual(await page.evaluate(() => scrollY), start.y, 'page scrolled');
      const item = page.locator('#gallery .hang > .reveal');
      assert(await item.evaluate((el) => el.classList.contains('is-in')), 'sliver not revealed');
      assert.deepStrictEqual(await opacities(page, '#gallery .hang > .reveal'), ['1']);
    },
  },
  {
    name: 'reveal on load at a deep link',
    run: async (page) => {
      // a fresh tab: reloading would restore the old scroll position instead
      const linked = await page.context().newPage();
      await linked.goto(page.url() + '#message');
      await linked.waitForTimeout(2500);
      const onScreen = await linked.$$eval('#message .reveal', (els) => els
        .filter((el) => el.getBoundingClientRect().top < innerHeight - 24)
        .map((el) => getComputedStyle(el).opacity));
      assert(onScreen.length > 1, 'nothing on screen');
      assert.deepStrictEqual([...new Set(onScreen)], ['1']);
      // the finale runs past one screen: the rest shows on the way down
      await linked.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      await linked.waitForTimeout(1500);
      assert.deepStrictEqual([...new Set(await opacities(linked, '#message .reveal'))], ['1']);
    },
  },
  {
    name: 'handle is labelled Instagram',
    run: async (page) => {
      const label = page.locator('#message .handle-line .handle-label');
      assert.strictEqual((await label.textContent()).trim(), 'Instagram');
      assert(await label.isVisible(), 'label hidden');
      assert.strictEqual(await page.locator('#message a.handle .handle-label').count(), 0);
      assert.strictEqual(await page.locator('#message a.handle').getAttribute('aria-label'),
        '@me_reecedry on Instagram');
    },
  },
  {
    name: 'finale fits a laptop screen down to the handle',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      await page.evaluate(() => document.fonts.ready);
      const bottom = await page.evaluate(() => {
        document.querySelector('#message').scrollIntoView({ behavior: 'instant' });
        return document.querySelector('#message a.handle').getBoundingClientRect().bottom;
      });
      assert(bottom <= 900, `handle ends at ${bottom}`);
    },
  },
];
