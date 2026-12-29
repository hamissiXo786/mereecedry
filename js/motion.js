// The page has a voice: scroll speed is its volume. Everything that moves reads
// MD.level (0 quiet, 1 loud) from this one loop.
(function () {
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MD = window.MD = { reduced: reduced, paused: false, level: 0, dir: 1 };
  var subscribers = [];

  // fn({ level, dir, y, vh, dt, time, paused }) runs every frame. Keep it cheap, and skip
  // the work when the element is off screen. Never runs under reduced motion.
  MD.onFrame = function (fn) { subscribers.push(fn); };

  // Adds .is-in the first time el is seen. Hide things only under html.js-motion,
  // so that no-JS and reduced motion always show everything.
  var observer = !reduced && window.IntersectionObserver && new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  MD.enter = function (el) {
    if (observer) observer.observe(el); else el.classList.add('is-in');
  };

  // Stops what moves by itself. Scroll-linked movement stays, as the reader drives it.
  MD.setPaused = function (value) {
    MD.paused = value;
    root.classList.toggle('motion-paused', value);
  };

  // Splits a heading into letters that widen near the pointer, or, with no mouse,
  // as a slow wave plus the scroll level. min/max are width-axis values (62 to 125).
  // The heading must have room for its letters at max, and must not wrap mid-word.
  MD.swell = function (heading, min, max) {
    if (reduced) return;
    heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
    var letters = [];
    (function split(node) {
      [].slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType !== 3) return split(child);
        var holder = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part.trim()) { if (part) holder.appendChild(document.createTextNode(' ')); return; }
          var word = holder.appendChild(document.createElement('span'));
          word.className = 'word';
          word.setAttribute('aria-hidden', 'true');
          part.split('').forEach(function (c) {
            var l = word.appendChild(document.createElement('span'));
            l.className = 'l'; l.textContent = c;
            letters.push({ el: l, w: min, shown: 0 });
          });
        });
        node.replaceChild(holder, child);
      });
    })(heading);
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var visible = false;
    if (window.IntersectionObserver) new IntersectionObserver(function (e) {
      visible = e[e.length - 1].isIntersecting;
    }).observe(heading); else visible = true;
    MD.onFrame(function (f) {
      if (!visible) return;
      // read everything first, then write, so a frame lays out once
      var reach = 0;
      if (fine && pointer.on) {
        var r = heading.getBoundingClientRect();
        reach = pointer.y > r.top - 120 && pointer.y < r.bottom + 120 ? 1 : 0;
      }
      var boxes = reach ? letters.map(function (l) { return l.el.getBoundingClientRect(); }) : null;
      letters.forEach(function (l, i) {
        var want;
        if (reach) {
          var b = boxes[i];
          var d = Math.hypot(pointer.x - (b.left + b.right) / 2, (pointer.y - (b.top + b.bottom) / 2) * 0.6);
          want = Math.max(0, 1 - d / 320);
        } else {
          want = f.paused ? 0 : (0.5 + 0.5 * Math.sin(f.time / 700 - i * 0.7)) * (0.25 + 0.75 * f.level);
        }
        l.w += (min + (max - min) * want - l.w) * 0.14;
        if (Math.abs(l.w - l.shown) < 0.3) return;
        l.shown = l.w;
        l.el.style.setProperty('--w', l.w.toFixed(1));
      });
    });
  };
  var pointer = { x: 0, y: 0, on: false };
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse') { pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true; }
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { pointer.on = false; });

  if (reduced) return;
  root.classList.add('js-motion');

  // --- level meters ---
  var meters = [].map.call(document.querySelectorAll('[data-levels]'), function (el) {
    var bars = [];
    var count = window.innerWidth < 640 ? 14 : 32;
    for (var i = 0; i < count; i++) {
      // layered sines: uneven like speech, and the same on every visit
      var peak = 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7) * 0.6 + Math.sin(i * 0.53 + 1) * 0.4);
      bars.push({ el: el.appendChild(document.createElement('i')), peak: peak, phase: i * 0.9 });
    }
    return { room: el.parentNode, bars: bars, on: false };
  });
  MD.onFrame(function (f) {
    meters.forEach(function (m) {
      var top = m.room.getBoundingClientRect().top / f.vh; // 1 entering, 0 settled
      var on = top > 0 && top < 1;
      if (!on && !m.on) return;
      m.on = on;
      var swell = on ? Math.sin(Math.PI * (1 - top)) : 0;
      m.bars.forEach(function (b) {
        var wobble = f.paused ? 0 : Math.sin(f.time / 170 + b.phase) * (0.05 + 0.3 * f.level);
        b.el.style.transform = 'scaleY(' + Math.max(0, swell * (b.peak + wobble)).toFixed(4) + ')';
      });
    });
  });

  // --- hero depth: the name drifts up faster than she does. Nothing moves at rest. ---
  var name = document.querySelector('.marquee-wrap');
  var portrait = document.querySelector('.front');
  MD.onFrame(function (f) {
    if (f.y > f.vh) return;
    name.style.translate = '0 ' + (-f.y * 0.22).toFixed(1) + 'px';
    portrait.style.translate = '0 ' + (f.y * 0.1).toFixed(1) + 'px';
  });

  var lastY = window.scrollY, lastT = 0;
  function frame(time) {
    requestAnimationFrame(frame);
    var dt = Math.min(64, time - lastT || 16);
    var y = window.scrollY;
    var speed = Math.abs(y - lastY) / dt;            // px per ms
    if (y !== lastY) MD.dir = y > lastY ? 1 : -1;
    var target = Math.min(1, speed / 3);
    MD.level += (target - MD.level) * (target > MD.level ? 0.25 : 0.06); // fast up, slow down
    lastY = y; lastT = time;
    var f = { level: MD.level, dir: MD.dir, y: y, vh: window.innerHeight, dt: dt, time: time, paused: MD.paused };
    subscribers.forEach(function (fn) { fn(f); });
  }
  requestAnimationFrame(frame);
})();
