const assert = require('assert');

const phone = { width: 390, height: 844 };
const INSTAGRAM = 'https://www.instagram.com/me_reecedry/';

module.exports = [
  {
    name: 'page scrolls past hero',
    run: async (page) => {
      const m = await page.evaluate(() => ({
        scroll: document.documentElement.scrollHeight,
        inner: innerHeight,
        hero: document.querySelector('.hero').getBoundingClientRect().height,
      }));
      assert(m.scroll > m.inner * 2, `scrollHeight ${m.scroll} <= 2 * ${m.inner}`);
      assert(Math.abs(m.hero - m.inner) <= 2, `hero ${m.hero} != ${m.inner}`);
    },
  },
  {
    name: 'standards mode, language and headings',
    viewport: phone,
    run: async (page) => {
      const m = await page.evaluate(() => ({
        mode: document.compatMode,
        lang: document.documentElement.lang,
        viewport: !!document.querySelector('meta[name="viewport"]'),
        h1: [...document.querySelectorAll('h1')].map((h) => h.textContent),
        labels: [...document.querySelectorAll('.room-label')].map((l) => l.tagName),
        headings: [...document.querySelectorAll('section h2')].map((h) => h.closest('section').id),
        hero: document.querySelector('.hero').getBoundingClientRect().height,
        inner: innerHeight,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }));
      assert.strictEqual(m.mode, 'CSS1Compat');
      assert.strictEqual(m.lang, 'en');
      assert(m.viewport, 'no viewport meta');
      assert.deepStrictEqual(m.h1, ['Mereece Dry']);
      assert(m.labels.length >= 4 && m.labels.every((t) => t === 'P'), `labels ${m.labels}`);
      assert.deepStrictEqual(m.headings, ['story', 'jobs', 'gallery', 'message']);
      assert.strictEqual(m.hero, m.inner);
      assert(m.overflow <= 0, `overflows by ${m.overflow}px`);
    },
  },
  {
    name: 'sections exist',
    run: async (page) => {
      for (const id of ['story', 'jobs', 'gallery', 'message']) {
        assert.strictEqual(await page.locator(`section#${id}`).count(), 1, `section#${id}`);
      }
    },
  },
  {
    name: 'nav targets',
    run: async (page) => {
      const hrefs = await page.$$eval('.cluster a', (as) => as.map((a) => a.getAttribute('href')));
      for (const h of ['#story', '#jobs', '#gallery', '#message']) {
        assert(hrefs.includes(h), `desktop nav lacks ${h}`);
      }
      assert(await page.locator(`a[href="${INSTAGRAM}"]`).count() > 0, 'no Instagram link');
      const external = await page.$$eval(`a[href="${INSTAGRAM}"]`, (as) =>
        as.every((a) => a.target === '_blank' && a.rel === 'noopener'));
      assert(external, 'Instagram link must open in a new tab with rel=noopener');
      const texts = await page.$$eval('a', (as) => as.map((a) => a.textContent));
      assert(!texts.some((t) => /TikTok|YouTube/.test(t)), 'TikTok/YouTube link present');
    },
  },
  {
    name: 'hero copy',
    run: async (page) => {
      const left = await page.textContent('.footer .left');
      for (const s of ['TV & Radio Host', 'Multimedia Personality', 'Durban, South Africa']) {
        assert(left.includes(s), `footer left lacks ${s}`);
      }
      const right = await page.textContent('.footer .right');
      for (const s of ['Find her on', '@me_reecedry']) {
        assert(right.includes(s), `footer right lacks ${s}`);
      }
      const all = await page.textContent('body');
      assert(!all.includes('Marcus'), 'Marcus still present');
      assert(!all.includes('The Office'), 'The Office still present');
      assert.strictEqual((await page.textContent('.cluster > div')).trim(), '2026');
    },
  },
  {
    name: 'drawer link closes and scrolls',
    viewport: phone,
    run: async (page) => {
      await page.click('#burger');
      await page.click('#panel >> text=Story');
      await page.waitForTimeout(1000);
      const m = await page.evaluate(() => ({
        open: document.querySelector('.hero').classList.contains('is-open'),
        overflow: document.body.style.overflow,
        top: document.querySelector('#story')?.getBoundingClientRect().top,
      }));
      assert(!m.open, 'drawer still open');
      assert.strictEqual(m.overflow, '');
      assert(m.top >= -5 && m.top <= 120, `#story top ${m.top}`);
    },
  },
];
