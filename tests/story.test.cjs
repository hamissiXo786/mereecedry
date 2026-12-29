const assert = require('assert');

const phone = { width: 390, height: 844 };
const WORDS = ['TV Host', 'Radio Host', 'MC', 'Multimedia Personality'];

const show = async (page) => {
  await page.$eval('#story', (el) => el.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(1600);
};
const showTicker = async (page) => {
  await page.$eval('.ticker', (el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(1500); // let the scroll loudness die down
};
const offsets = (page) => page.$$eval('.ticker-track', (els) =>
  els.map((el) => new DOMMatrix(getComputedStyle(el).transform).m41));
const lineShifts = (page) => page.$$eval('.story-title .line > span', (els) =>
  els.map((el) => getComputedStyle(el).translate));
const still = (shift) => shift === 'none' || /^0px( 0(px|%))?$/.test(shift);

// boxes of the headline lines, the paragraphs, and her eye and mouth (fractions of the halftone)
const layout = (page) => page.evaluate(() => {
  const box = (sel) => [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect().toJSON());
  const img = box('.story-art img')[0];
  const part = (x1, x2, y1, y2) => ({
    left: img.left + img.width * x1, right: img.left + img.width * x2,
    top: img.top + img.height * y1, bottom: img.top + img.height * y2,
  });
  return {
    img,
    story: box('#story')[0],
    lines: box('.story-title .line > span'),
    text: box('.story .room-label, .story-title .line > span, .story-lead, .story-more'),
    paras: box('.story-lead, .story-more'),
    eye: part(0.36, 0.52, 0.39, 0.48),
    mouth: part(0.39, 0.60, 0.57, 0.68),
    hairTop: img.top + img.height * 0.18,
    vw: document.documentElement.clientWidth,
    vh: innerHeight,
  };
});
const hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

module.exports = [
  {
    name: 'story content and ticker words',
    run: async (page) => {
      const title = await page.$$eval('.story-title .line', (ls) => ls.map((l) => l.textContent));
      assert.deepStrictEqual(title, ['TV & Radio', 'Host.', 'Durban.']);
      const bands = await page.$$eval('.ticker-run:first-child', (runs) =>
        runs.map((r) => [...r.querySelectorAll('span')].slice(0, 4).map((s) => s.textContent)));
      assert.deepStrictEqual(bands, [WORDS, WORDS]);
    },
  },
  {
    name: 'story lines are revealed in view',
    run: async (page) => {
      assert((await lineShifts(page)).every((s) => !still(s)), 'lines shown before the room');
      await show(page);
      assert((await lineShifts(page)).every(still), `lines not revealed: ${await lineShifts(page)}`);
    },
  },
  {
    name: 'story portrait and type fit on desktop without covering her face',
    run: async (page) => {
      for (const [width, height] of [[1440, 900], [1280, 640], [1024, 768], [1920, 1080]]) {
        await page.setViewportSize({ width, height });
        await show(page);
        const m = await layout(page);
        const at = `at ${width}x${height}`;
        for (const line of m.lines) {
          assert(!hits(line, m.eye), `headline covers her eye ${at}`);
          assert(!hits(line, m.mouth), `headline covers her mouth ${at}`);
        }
        assert(m.lines.some((l) => l.right > m.img.left + m.img.width * 0.14), `type and portrait apart ${at}`);
        assert(m.img.right > m.vw && m.img.height >= m.vh, `portrait not huge and bleeding ${at}`);
        assert(m.img.bottom >= m.story.bottom - 1, `portrait floats ${at}`);
        assert(m.hairTop >= m.story.top, `hair above the room ${at}`);
        for (const t of m.text) {
          assert(t.left >= 0 && t.top >= 0 && t.bottom <= m.vh, `text off screen ${at}`);
        }
      }
    },
  },
  {
    name: 'story stacks on phone and upright tablet',
    viewport: phone,
    run: async (page) => {
      for (const [width, height] of [[390, 844], [320, 640], [768, 1024]]) {
        await page.setViewportSize({ width, height });
        await show(page);
        const m = await layout(page);
        const at = `at ${width}x${height}`;
        for (const t of m.text) assert(t.left >= 0 && t.right <= m.vw, `text clipped ${at}`);
        assert(m.paras[0].top >= m.lines[2].bottom - 1, `paragraphs not under headline ${at}`);
        assert(m.hairTop >= m.paras[1].bottom, `portrait over the words ${at}`);
        assert(m.img.left <= m.vw * 0.01 && m.img.right >= m.vw, `portrait not full bleed ${at}`);
        assert(m.img.bottom >= m.story.bottom - 1, `portrait floats ${at}`);
      }
    },
  },
  {
    name: 'story bands loop with no gap, in opposite directions',
    run: async (page) => {
      await showTicker(page);
      const bands = await page.$$eval('.ticker-band', (els) => els.map((el) => {
        const [a, b] = el.querySelectorAll('.ticker-run');
        return { band: el.offsetWidth, a: a.offsetWidth, b: b.offsetWidth, same: a.innerHTML === b.innerHTML };
      }));
      for (const b of bands) {
        assert(b.same && Math.abs(b.a - b.b) <= 1, 'halves differ');
        assert(b.a >= b.band, `half ${b.a} narrower than band ${b.band}`);
      }
      const before = await offsets(page);
      await page.waitForTimeout(400);
      const after = await offsets(page);
      const moved = after.map((x, i) => x - before[i]);
      // a wrap jumps by one half, so compare modulo that
      const steps = moved.map((d, i) => d - Math.round(d / bands[i].a) * bands[i].a);
      assert(steps[0] < 0 && steps[1] > 0, `bands moved ${steps}`);
      for (let i = 0; i < 2; i++) assert(after[i] <= 0 && after[i] >= -bands[i].a - 1, `offset ${after[i]}`);
    },
  },
  {
    name: 'story pause button stops and restarts the bands',
    viewport: phone,
    run: async (page) => {
      await showTicker(page);
      const button = page.locator('.motion-toggle');
      const box = await button.boundingBox();
      assert(box.height >= 44, `button ${box.height}px high`);
      const moved = async () => {
        const a = await offsets(page);
        await page.waitForTimeout(400);
        const b = await offsets(page);
        return a.some((x, i) => x !== b[i]);
      };
      await button.click();
      assert.strictEqual(await button.textContent(), 'Play motion');
      assert.strictEqual(await button.getAttribute('aria-pressed'), 'true');
      assert(!(await moved()), 'bands move while paused');
      await button.click();
      assert.strictEqual(await button.textContent(), 'Pause motion');
      assert.strictEqual(await button.getAttribute('aria-pressed'), 'false');
      assert(await moved(), 'bands did not restart');
    },
  },
  {
    name: 'story is still and complete under reduced motion',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      assert((await lineShifts(page)).every(still), 'lines hidden');
      await showTicker(page);
      const a = await offsets(page);
      await page.waitForTimeout(400);
      assert.deepStrictEqual(await offsets(page), a);
      assert(!(await page.locator('.motion-toggle').isVisible()), 'pause button shown');
      assert(await page.locator('.ticker-run').count() === 4, 'bands empty');
      assert.strictEqual(await page.$eval('.story-art', (el) => getComputedStyle(el).translate), 'none');
    },
  },
  {
    name: 'story is still and complete without JS',
    context: { javaScriptEnabled: false },
    run: async (page) => {
      assert((await lineShifts(page)).every(still), 'lines hidden');
      assert(!(await page.locator('.motion-toggle').isVisible()), 'dead button shown');
      const text = await page.$$eval('.ticker-track', (els) =>
        els.map((el) => getComputedStyle(el, '::before').content));
      for (const t of text) for (const w of WORDS) assert(t.includes(w), `band lacks ${w}`);
    },
  },
];
