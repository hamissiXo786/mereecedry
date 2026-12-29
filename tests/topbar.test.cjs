const assert = require('assert');

const phone = { width: 390, height: 844 };
const to = async (page, sel) => {
  await page.$eval(sel, (el) => el.scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(700);
};
const visibility = (page) => page.$eval('#topbar', (el) => getComputedStyle(el).visibility);
const current = (page) =>
  page.$$eval('#topbar a[aria-current="true"]', (as) => as.map((a) => a.getAttribute('href')));
const focusable = (page) => page.$eval('#topbar .topbar-book', (el) => {
  el.focus();
  return document.activeElement === el;
});

module.exports = [
  {
    name: 'top bar hidden and unfocusable over the hero, shown after it',
    run: async (page) => {
      assert.strictEqual(await visibility(page), 'hidden');
      assert(!(await focusable(page)), 'hidden bar took focus');
      await to(page, '#story');
      assert.strictEqual(await visibility(page), 'visible');
      const box = await page.locator('#topbar').boundingBox();
      assert.strictEqual(box.y, 0);
      assert.strictEqual(box.height, 56);
      assert(await focusable(page), 'shown bar cannot take focus');
      await to(page, '#hero');
      assert.strictEqual(await visibility(page), 'hidden');
    },
  },
  {
    name: 'top bar marks the current room',
    run: async (page) => {
      for (const id of ['story', 'jobs', 'gallery', 'message']) {
        await to(page, '#' + id);
        assert.deepStrictEqual(await current(page), ['#' + id]);
      }
      await to(page, '#gallery');
      assert.strictEqual(await page.$eval('#topbar a[aria-current]', (a) => getComputedStyle(a).color),
        'rgb(238, 122, 58)');
    },
  },
  {
    name: 'top bar Book link reaches the message room',
    run: async (page) => {
      await to(page, '#story');
      await page.click('#topbar .topbar-book');
      await page.waitForFunction(() =>
        Math.abs(document.querySelector('#message').getBoundingClientRect().top) < 5);
      const label = await page.locator('#message .room-label').boundingBox();
      assert(label.y >= 56, 'label hidden under the bar');
    },
  },
  {
    name: 'burger sits centred in the bar on phones, clear of the Book block',
    viewport: phone,
    run: async (page) => {
      for (const width of [320, 390, 639]) {
        await page.setViewportSize({ width, height: 844 });
        await to(page, '#story');
        const bar = await page.locator('#topbar').boundingBox();
        const burger = await page.locator('#burger').boundingBox();
        const book = await page.locator('#topbar .topbar-book').boundingBox();
        const name = await page.locator('#topbar .topbar-name').boundingBox();
        const off = burger.y + burger.height / 2 - (bar.y + bar.height / 2);
        assert(Math.abs(off) <= 1, `${off}px off centre at ${width}`);
        assert(book.x + book.width <= burger.x, `burger over Book at ${width}`);
        assert(name.x + name.width <= book.x, `name over Book at ${width}`);
        assert.strictEqual(book.height, bar.height);
        assert(await page.locator('#topbar ul').isHidden());
      }
      // the menu still opens from there
      await page.click('#burger');
      assert.strictEqual(await page.getAttribute('#burger', 'aria-expanded'), 'true');
    },
  },
  {
    name: 'top bar stays away without JavaScript',
    context: { javaScriptEnabled: false },
    run: async (page) => {
      assert.strictEqual(await visibility(page), 'hidden');
    },
  },
];
