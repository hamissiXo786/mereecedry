const assert = require('assert');

const desk = { width: 1440, height: 900 };
const short = { width: 1280, height: 640 };
const phone = { width: 390, height: 844 };
const IDS = ['station-radio', 'station-tv', 'station-mc'];

// scroll to where station i sits in the flow, plus `extra` screens
const tune = async (page, i, extra = 0) => {
  await page.evaluate(([i, extra]) => {
    const section = document.querySelector('#jobs');
    let y = section.getBoundingClientRect().top + scrollY;
    [...section.querySelectorAll('.station')].slice(0, i).forEach((s) => {
      y += s.offsetHeight + parseFloat(getComputedStyle(s).marginBottom);
    });
    scrollTo({ top: y + extra * innerHeight, behavior: 'instant' });
  }, [i, extra]);
  await page.waitForTimeout(700);
};

const current = (page) => page.$$eval('.dial a[aria-current="true"]', (a) => a.map((x) => x.getAttribute('href')));

// the station's words and photo are on screen, clear of the bar and the dial
const readable = async (page, i) => {
  const m = await page.evaluate((id) => {
    const s = document.getElementById(id);
    const box = (q) => s.querySelector(q).getBoundingClientRect().toJSON();
    const bar = document.querySelector('#topbar').getBoundingClientRect();
    return {
      vw: document.documentElement.clientWidth, vh: innerHeight, bar: Math.max(0, bar.bottom),
      dial: document.querySelector('.dial').getBoundingClientRect().top,
      label: box('.room-label'), title: box('.station-title'), text: box('.station-text'), photo: box('.station-photo'),
      letters: [...s.querySelectorAll('.station-title .l')].map((l) => l.getBoundingClientRect().toJSON()),
      size: parseFloat(getComputedStyle(s.querySelector('.station-work')).fontSize),
    };
  }, IDS[i]);
  const where = `${IDS[i]} at ${m.vw}x${m.vh}`;
  assert(m.label.top >= m.bar - 1, `${where}: label under the bar`);
  assert(m.title.top >= m.label.bottom - 2, `${where}: title over the label`);
  for (const key of ['title', 'text', 'photo']) {
    assert(m[key].top >= m.bar - 1 && m[key].bottom <= m.dial + 8, `${where}: ${key} ${m[key].top}..${m[key].bottom}, dial ${m.dial}`);
    assert(m[key].left >= -1 && m[key].right <= m.vw + 1, `${where}: ${key} off the side`);
  }
  assert(m.photo.right <= m.text.left || m.photo.left >= m.text.right || m.photo.bottom <= m.text.top + 1, `${where}: photo over the text`);
  assert(m.photo.height >= 200 && m.photo.width <= 440, `${where}: photo ${m.photo.width}x${m.photo.height}`);
  assert(m.title.bottom <= m.text.top + 1, `${where}: title over the text`);
  assert(m.size >= 16, `${where}: small text`);
  const left = Math.min(...m.letters.map((l) => l.left));
  const right = Math.max(...m.letters.map((l) => l.right));
  assert(left >= -1 && right <= m.vw + 1, `${where}: letters ${left}..${right}`);
  assert(right - left > m.vw * 0.9, `${where}: title only ${right - left}px wide`);
};

const everyStation = async (page) => {
  for (let i = 0; i < 3; i++) {
    await tune(page, i);
    await readable(page, i);
  }
};

module.exports = [
  {
    name: 'jobs: three stations with their content and no invented years',
    run: async (page) => {
      const text = (await page.textContent('#jobs')).replace(/\s+/g, ' ');
      for (const s of ['Radio', 'Presenter', 'Durban Youth Radio, Durban', 'Television', 'Presenter & interviewer',
        'On-camera interviews and event coverage', 'Live & Corporate', 'MC & host', 'Brand activations, launches and corporate events']) {
        assert(text.includes(s), `missing ${s}`);
      }
      assert(!/\b(19|20)\d\d\b|—|to confirm/i.test(text), 'a year or placeholder is printed');
      const names = await page.$$eval('#jobs h3', (hs) => hs.map((h) => h.getAttribute('aria-label')));
      assert.deepStrictEqual(names, ['Radio', 'Television', 'Live & Corporate MC']);
    },
  },
  {
    name: 'jobs: stations stick and stack',
    run: async (page) => {
      await tune(page, 0, 0.6);
      const m = await page.$$eval('.station', (s) => s.map((x) => x.getBoundingClientRect().top));
      assert(Math.abs(m[0]) < 2, `radio not stuck: ${m[0]}`);
      assert(m[1] > 0 && m[1] < 900, `television not rising over it: ${m[1]}`);
      const over = await page.evaluate((top) => document.elementFromPoint(700, top + 40).closest('.station').id, m[1]);
      assert.strictEqual(over, 'station-tv');
      await tune(page, 2);
      const tops = await page.$$eval('.station', (s) => s.map((x) => Math.abs(Math.round(x.getBoundingClientRect().top))));
      assert.deepStrictEqual(tops, [0, 0, 0]);
      // nothing shows under the dial where the section ends
      await page.$eval('#jobs', (el) => scrollTo({ top: el.getBoundingClientRect().bottom + scrollY - innerHeight, behavior: 'instant' }));
      await page.waitForTimeout(400);
      const end = await page.evaluate(() => ['.dial', '#jobs', '#station-mc'].map((q) => document.querySelector(q).getBoundingClientRect().bottom));
      end.forEach((b) => assert(Math.abs(b - 900) < 2, `bottoms ${end}`));
    },
  },
  {
    name: 'jobs: needle tracks scroll and aria-current follows',
    run: async (page) => {
      const needle = () => page.$eval('.dial-needle', (n) => {
        const r = n.getBoundingClientRect();
        return (r.left + r.right) / 2 / document.documentElement.clientWidth;
      });
      for (let i = 0; i < 3; i++) {
        await tune(page, i);
        await page.waitForTimeout(1500); // let the tremble die down
        assert(Math.abs((await needle()) - (1 + 2 * i) / 6) < 0.01, `needle ${await needle()} at station ${i}`);
        assert.deepStrictEqual(await current(page), ['#' + IDS[i]]);
      }
      await tune(page, 0, 0.675); // half way from radio to television
      await page.waitForTimeout(1500);
      const x = await needle();
      assert(x > 0.25 && x < 0.42, `needle ${x} half way`);
    },
  },
  {
    name: 'jobs: each dial link lands on its station from above and below',
    run: async (page) => {
      for (let i = 0; i < 3; i++) {
        for (const from of ['above', 'below']) {
          // start at one end of the section, where the dial is on screen
          await tune(page, from === 'above' ? 0 : 2, from === 'above' ? -0.3 : 0.2);
          await page.click(`.dial a[href="#${IDS[i]}"]`);
          await page.waitForTimeout(1600);
          const top = await page.$eval('#' + IDS[i], (el) => el.getBoundingClientRect().top);
          assert(Math.abs(top) <= 2, `${IDS[i]} from ${from}: top ${top}`);
          assert.deepStrictEqual(await current(page), ['#' + IDS[i]]);
          const front = await page.evaluate(() => document.elementFromPoint(20, innerHeight / 2).closest('.station').id);
          assert.strictEqual(front, IDS[i], `covered from ${from}`);
        }
      }
    },
  },
  {
    name: 'jobs: everything reachable and readable on a short desktop screen',
    viewport: short,
    run: everyStation,
  },
  {
    name: 'jobs: everything reachable and readable on a phone',
    viewport: phone,
    run: async (page) => {
      await everyStation(page);
      const taps = await page.$$eval('.dial a', (a) => a.map((x) => x.getBoundingClientRect().height));
      assert(taps.every((h) => h >= 44), `tap targets ${taps}`);
    },
  },
  {
    name: 'jobs: titles stay on screen at full swell',
    viewport: desk,
    run: async (page) => {
      for (const size of [desk, phone, short]) {
        await page.setViewportSize(size);
        await page.waitForTimeout(500);
        const spill = await page.evaluate(() => [...document.querySelectorAll('.station-title')].map((t) => {
          const letters = [...t.querySelectorAll(':scope > .word .l')];
          const rest = parseFloat(t.style.getPropertyValue('--w'));
          letters.forEach((l) => l.style.setProperty('--w', rest + 12));
          const word = t.querySelector(':scope > .word');
          const wide = letters.reduce((sum, l) => sum + l.getBoundingClientRect().width, 0);
          return wide - word.getBoundingClientRect().width;
        }));
        assert(spill.every((s) => s <= 4), `${size.width}: letters wider than the line by ${spill}`);
      }
    },
  },
  {
    name: 'jobs: plain and complete under reduced motion',
    viewport: short,
    context: { reducedMotion: 'reduce' },
    run: async (page) => {
      const pos = await page.$$eval('.station, .dial', (s) => s.map((x) => getComputedStyle(x).position));
      assert(pos.every((p) => p === 'relative'), `positions ${pos}`);
      assert(!(await page.isVisible('.dial-needle')), 'needle shown');
      for (let i = 0; i < 3; i++) {
        await page.click('#jobs .dial a >> nth=' + i);
        await page.waitForTimeout(700);
        const m = await page.$eval('#' + IDS[i], (s) => ({
          top: s.getBoundingClientRect().top, height: s.offsetHeight,
          text: s.querySelector('.station-text').getBoundingClientRect().bottom,
          spill: s.querySelector('.station-title').scrollWidth - s.querySelector('.station-title').clientWidth,
        }));
        assert(Math.abs(m.top) <= 2, `${IDS[i]} top ${m.top}`);
        assert(m.height <= 660 && m.text <= 660 && m.spill <= 1, `${IDS[i]} ${JSON.stringify(m)}`);
      }
    },
  },
  {
    name: 'jobs: plain and complete without JavaScript',
    viewport: phone,
    context: { javaScriptEnabled: false },
    run: async (page) => {
      for (let i = 0; i < 3; i++) {
        const s = page.locator('#' + IDS[i]);
        for (const q of ['.station-title', '.station-photo', '.station-role', '.station-work']) {
          assert(await s.locator(q).isVisible(), `${IDS[i]} ${q} hidden`);
        }
        const m = await s.evaluate((el) => {
          const box = (q) => el.querySelector(q).getBoundingClientRect().toJSON();
          return { pos: getComputedStyle(el).position, title: box('.station-title'), photo: box('.station-photo'), text: box('.station-text') };
        });
        assert.strictEqual(m.pos, 'relative');
        assert(m.title.bottom <= m.photo.top + 20 && m.photo.bottom <= m.text.top + 1, `${IDS[i]} overlaps ${JSON.stringify(m)}`);
        assert(m.title.left >= -1 && m.title.right <= 391, `${IDS[i]} title ${m.title.left}..${m.title.right}`);
      }
      await page.click('.dial a >> nth=1');
      await page.waitForTimeout(1200);
      const top = await page.$eval('#station-tv', (el) => el.getBoundingClientRect().top);
      assert(Math.abs(top) <= 2, `anchor lands at ${top}`);
    },
  },
];
