const assert = require('assert');

const phone = { width: 390, height: 844 };
const TITLES = ['Radio', 'Television', 'Live & Corporate MC'];

const cards = (page) => page.locator('#jobs .job-card');
const positions = (page) => page.$$eval('#jobs .job-card', (els) => els.map((el) => getComputedStyle(el).position));
const text = async (node, sel) => (await node.locator(sel).textContent({ timeout: 1000 })).trim();

module.exports = [
  {
    name: 'jobs three cards',
    run: async (page) => {
      assert.strictEqual((await page.locator('#jobs .room-label').textContent()).trim(), '(02) Jobs');
      assert.strictEqual(await cards(page).count(), 3);
      const heads = await page.locator('#jobs .job-card h3.display').allTextContents();
      assert.deepStrictEqual(heads.map((s) => s.trim()), TITLES);
      assert.deepStrictEqual(await page.locator('#jobs .job-index').allTextContents(),
        ['(01/03)', '(02/03)', '(03/03)']);
    },
  },
  {
    name: 'jobs card fields',
    run: async (page) => {
      const fields = await page.$$eval('#jobs .job-card', (els) => els.map((el) => getComputedStyle(el).backgroundColor));
      assert.deepStrictEqual(fields, ['rgb(238, 122, 58)', 'rgb(239, 238, 233)', 'rgb(172, 47, 99)']);
    },
  },
  {
    name: 'jobs card photos',
    run: async (page) => {
      const expected = ['02', '11', '01'];
      for (let i = 0; i < 3; i++) {
        const img = cards(page).nth(i).locator('img');
        assert.strictEqual(await img.getAttribute('src', { timeout: 1000 }), `assets/gallery/${expected[i]}.webp`);
        assert((await img.getAttribute('alt')).trim(), 'empty alt');
        await img.scrollIntoViewIfNeeded();
        await img.evaluate((el) => el.decode());
        const { width } = await img.boundingBox();
        assert(width > 0 && width <= 480, `photo width ${width}`);
      }
    },
  },
  {
    name: 'jobs radio credit',
    run: async (page) => {
      const row = cards(page).nth(0).locator('.credit');
      const expected = { role: 'Presenter', work: 'Durban Youth Radio', place: 'Durban', year: 'Year to confirm' };
      for (const [cls, value] of Object.entries(expected)) {
        assert.strictEqual(await text(row, '.' + cls), value, cls);
      }
    },
  },
  {
    name: 'jobs television and mc credits',
    run: async (page) => {
      const credits = [
        { role: 'Presenter & interviewer', work: 'On-camera interviews and event coverage', place: 'South Africa', year: '—' },
        { role: 'MC & host', work: 'Brand activations, launches and corporate events', place: 'Durban', year: '—' },
      ];
      for (const [i, expected] of credits.entries()) {
        const row = cards(page).nth(i + 1).locator('.credit');
        assert.strictEqual(await row.count(), 1);
        for (const [cls, value] of Object.entries(expected)) {
          assert.strictEqual(await text(row, '.' + cls), value, cls);
        }
      }
    },
  },
  {
    name: 'story bio',
    run: async (page) => {
      const last = page.locator('#story .wall-text').last();
      assert.strictEqual((await last.textContent()).trim(),
        'From the studio desk to the event floor, she is at home behind a microphone — hosting, interviewing and keeping a room moving.');
      assert(await last.evaluate((el) => el.classList.contains('reveal')));
      assert(!(await page.textContent('#story')).includes('Her own words to come.'));
    },
  },
  {
    name: 'jobs unknown years are quiet text of one weight',
    run: async (page) => {
      const spans = await page.$$eval('#jobs .credit .pending', (els) => els.map((el) => {
        const s = getComputedStyle(el);
        return [s.borderTopStyle, s.borderBottomStyle, s.paddingTop, s.paddingLeft, s.fontStyle,
          s.fontWeight, s.fontFamily.split(',')[0]].join(' ');
      }));
      assert.strictEqual(spans.length, 3);
      assert.deepStrictEqual([...new Set(spans)], ['none none 0px 0px italic 400 "Instrument Serif"']);
    },
  },
  {
    name: 'jobs no invented years',
    run: async (page) => {
      const all = await page.textContent('#jobs');
      assert(!/\d{4}/.test(all), `year in jobs: ${all}`);
    },
  },
  {
    name: 'jobs text contrast on every field',
    run: async (page) => {
      const low = await page.$$eval('#jobs .job-card', (els) => {
        const lum = (c) => c.match(/[\d.]+/g).slice(0, 3).map((v) => {
          const s = v / 255;
          return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
        return els.flatMap((card) => {
          const bg = lum(getComputedStyle(card).backgroundColor);
          return [...card.querySelectorAll('h3, span, p')].map((el) => {
            const fg = lum(getComputedStyle(el).color);
            const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
            return ratio < 4.5 ? `${el.textContent}: ${ratio.toFixed(2)}` : null;
          }).filter(Boolean);
        });
      });
      assert.deepStrictEqual(low, []);
    },
  },
  {
    name: 'jobs sticky stack',
    run: async (page) => {
      assert.deepStrictEqual(await positions(page), ['sticky', 'sticky', 'sticky']);
      const tops = await page.$$eval('#jobs .job-card', (els) => els.map((el) => parseFloat(getComputedStyle(el).top)));
      assert(tops[0] < tops[1] && tops[1] < tops[2], `tops ${tops}`);
      // once the last card arrives, each earlier one still shows an edge above it
      await page.evaluate(() => {
        const stack = document.querySelector('#jobs .job-stack');
        const last = stack.lastElementChild;
        scrollTo({ top: stack.getBoundingClientRect().bottom + scrollY - last.offsetHeight
          - parseFloat(getComputedStyle(last).top), behavior: 'instant' });
      });
      await page.waitForTimeout(1200);
      const at = await page.$$eval('#jobs .job-card', (els) => els.map((el) => el.getBoundingClientRect().top));
      at.forEach((y, i) => assert(Math.abs(y - tops[i]) <= 2, `card ${i} at ${y}, wants ${tops[i]}`));
    },
  },
  {
    name: 'jobs stuck cards fit a 1280x720 screen',
    viewport: { width: 1280, height: 720 },
    run: async (page) => {
      await page.evaluate(() => document.fonts.ready);
      assert.deepStrictEqual(await positions(page), ['sticky', 'sticky', 'sticky']);
      for (let i = 0; i < 3; i++) {
        // scroll until card i has reached its sticky top
        await page.evaluate((n) => {
          const stack = document.querySelector('#jobs .job-stack');
          const gap = parseFloat(getComputedStyle(stack).rowGap);
          let y = stack.getBoundingClientRect().top + scrollY;
          [...stack.children].slice(0, n).forEach((c) => {
            y += c.getBoundingClientRect().height + parseFloat(getComputedStyle(c).marginBottom) + gap;
          });
          scrollTo({ top: y - parseFloat(getComputedStyle(stack.children[n]).top) + 1, behavior: 'instant' });
        }, i);
        const m = await cards(page).nth(i).evaluate((el) => ({
          at: el.getBoundingClientRect().top,
          top: parseFloat(getComputedStyle(el).top),
          height: el.getBoundingClientRect().height,
          screen: innerHeight,
        }));
        assert(Math.abs(m.at - m.top) <= 2, `card ${i} not stuck: at ${m.at}, wants ${m.top}`);
        assert(m.top + m.height <= m.screen, `card ${i}: ${m.top} + ${m.height} > ${m.screen}`);
      }
    },
  },
  ...[phone, { width: 1024, height: 600 }].map((viewport) => ({
    name: `jobs content reachable at ${viewport.width}x${viewport.height}`,
    viewport,
    run: async (page) => {
      for (const card of await cards(page).all()) {
        const m = await card.evaluate((el) => {
          return { position: getComputedStyle(el).position };
        });
        assert.strictEqual(m.position, 'static');
      }
    },
  })),
  {
    name: 'jobs photo above text on phone',
    viewport: phone,
    run: async (page) => {
      const photo = await cards(page).first().locator('.job-photo').boundingBox();
      const title = await cards(page).first().locator('h3').boundingBox();
      assert(photo.y + photo.height <= title.y + 24, 'photo not above title');
    },
  },
  {
    name: 'jobs nothing overflows',
    run: async (page) => {
      for (const width of [320, 390, 640, 899, 900, 1100, 1440, 2560]) {
        await page.setViewportSize({ width, height: 900 });
        const bad = await page.evaluate(() => {
          const out = [...document.querySelectorAll('#jobs h3, #jobs .credit span')]
            .filter((el) => el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0)
            .map((el) => el.textContent);
          if (document.documentElement.scrollWidth > innerWidth) out.push('page');
          return out;
        });
        assert.deepStrictEqual(bad, [], `at ${width}px`);
      }
    },
  },
  {
    name: 'jobs content revealed in view',
    viewport: phone,
    run: async (page) => {
      assert.strictEqual(await page.locator('#jobs .job-card.reveal').count(), 0);
      for (const node of await page.locator('#jobs .reveal').all()) {
        await node.scrollIntoViewIfNeeded();
        await page.waitForTimeout(1100);
        assert.strictEqual(await node.evaluate((el) => getComputedStyle(el).opacity), '1');
      }
    },
  },
  {
    name: 'jobs cards still under reduced motion',
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      assert.deepStrictEqual(await positions(page), ['static', 'static', 'static']);
    },
  },
  {
    name: 'jobs burger focus ring sits on its own fill',
    viewport: phone,
    run: async (page) => {
      await page.$eval('#jobs .job-card:nth-child(2)', (el) => el.scrollIntoView({ behavior: 'instant' }));
      await page.waitForTimeout(900);
      await page.focus('#burger');
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      const m = await page.$eval('#burger', (el) => {
        const s = getComputedStyle(el);
        return { offset: parseFloat(s.outlineOffset), style: s.outlineStyle, fill: s.backgroundColor };
      });
      assert.strictEqual(m.fill, 'rgb(18, 17, 16)');
      assert.strictEqual(m.style, 'solid');
      assert(m.offset < 0, `ring outside the fill: ${m.offset}`);
    },
  },
];
