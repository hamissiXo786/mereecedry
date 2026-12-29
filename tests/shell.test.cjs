const assert = require('assert');

const phone = { width: 390, height: 844 };
const INSTAGRAM = 'https://www.instagram.com/me_reecedry/';

const barColour = (page) =>
  page.$eval('#burger .bars i', (el) => getComputedStyle(el).backgroundColor);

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
    name: 'burger recolours on light sections',
    viewport: phone,
    run: async (page) => {
      const onLight = () => page.$eval('#burger', (el) => el.classList.contains('on-light'));
      await page.$eval('#story', (el) => el.scrollIntoView());
      await page.waitForTimeout(500);
      assert(await onLight(), 'no on-light over #story');
      await page.waitForTimeout(400);
      assert.strictEqual(await barColour(page), 'rgb(20, 20, 20)', 'bars not ink');
      // the drawer panel is dark, so the open burger stays cream
      await page.click('#burger');
      await page.waitForTimeout(700);
      assert.strictEqual(await barColour(page), 'rgb(239, 238, 233)', 'open bars not cream');
      await page.click('#burger');
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(500);
      assert(!(await onLight()), 'on-light left on over the hero');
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
