// The Jobs dial: fits each title to the screen, follows the scroll with the needle
// and tunes to a station when its link is clicked.
(function () {
  var MD = window.MD;
  var section = document.getElementById('jobs');
  if (!section || !MD) return;
  var stations = [].slice.call(section.querySelectorAll('.station'));
  var links = [].slice.call(section.querySelectorAll('.dial a'));
  var needle = section.querySelector('.dial-needle');
  var ticks = section.querySelector('.dial-ticks');
  var SWELL = 12; // width-axis units between a resting and a loud letter

  var parts = stations.map(function (el) {
    return { el: el, title: el.querySelector('.station-title'), photo: el.querySelector('.station-photo'),
      text: el.querySelector('.station-text'), w: 0 };
  });

  // Titles fill the width. The width axis is chosen so they also have height: wide
  // letters if the word is tall enough that way, condensed ones if not.
  function measure(title, w) {
    title.style.setProperty('--fit', w);
    title.style.fontSize = '100px';
    title.classList.add('is-measuring');
    var width = title.getBoundingClientRect().width;
    title.classList.remove('is-measuring');
    return width;
  }
  function fit(p) {
    var t = p.title, small = t.querySelector('small');
    var room = section.clientWidth * 0.975;
    var screen = window.innerHeight;
    var upright = section.clientWidth <= screen;
    // from the top of the title down to where the text starts
    var space = upright ? screen * 0.5 :
      screen - t.offsetTop - p.text.offsetHeight - (screen >= 560 ? 120 : 40);
    var smallH = small ? small.offsetHeight : 0;
    var tallest = Math.max(80, space - smallH);
    if (!p.w) {
      p.w = 112;
      while (p.w > 62 && room / measure(t, p.w + SWELL) * 82 < tallest * 0.75) p.w -= 10;
      p.w = Math.max(62, p.w);
    }
    var width = measure(t, p.w + SWELL);
    var size = Math.floor(Math.min(room / width * 100, tallest / 0.82));
    t.style.fontSize = size + 'px';
    t.style.setProperty('--w', p.w);
    // On an upright screen a long word comes out short, so it is pulled taller.
    var box = size * 0.82;
    var tall = upright ? Math.max(1, Math.min(1.5, screen * 0.17 / box)) : 1;
    t.style.transform = tall > 1 ? 'scaleY(' + tall.toFixed(3) + ')' : '';
    t.style.marginBottom = tall > 1 ? Math.ceil(box * (tall - 1)) + 'px' : '';
    p.el.style.setProperty('--fs', size + 'px');
  }

  // MD.swell leaves headings whole under reduced motion, but the letters still have
  // to be separate to spread the title across the screen.
  function splitStill(title) {
    title.setAttribute('aria-label', title.textContent.replace(/\s+/g, ' ').trim());
    var node = title.lastChild;
    var word = document.createElement('span');
    word.className = 'word';
    word.setAttribute('aria-hidden', 'true');
    node.textContent.trim().split('').forEach(function (c) {
      var l = word.appendChild(document.createElement('span'));
      l.className = 'l';
      l.textContent = c;
    });
    title.replaceChild(word, node);
  }

  function buildTicks() {
    var count = Math.floor(section.clientWidth / 50) * 5 + 1;
    if (section.clientWidth < 640) count = Math.floor(section.clientWidth / 9);
    if (ticks.children.length === count) return;
    ticks.textContent = '';
    for (var i = 0; i < count; i++) ticks.appendChild(document.createElement('i'));
  }

  // Where each station sits in the flow. A stuck element reports where it is painted,
  // so add up the heights instead.
  function starts() {
    var y = section.getBoundingClientRect().top + window.pageYOffset;
    return stations.map(function (el) {
      var mine = y;
      y += el.offsetHeight + parseFloat(getComputedStyle(el).marginBottom);
      return mine;
    });
  }

  var current = -1;
  function update(level, time) {
    var box = section.getBoundingClientRect(), vh = window.innerHeight;
    if (box.top > vh || box.bottom < 0) return;
    var at = starts(), y = window.pageYOffset;
    var sticky = getComputedStyle(stations[0]).position === 'sticky';
    var now = 0;
    for (var i = 1; i < at.length; i++) if (y + vh / 2 >= at[i]) now = i;
    if (now !== current) {
      current = now;
      links.forEach(function (a, i) {
        if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    if (!sticky) {
      parts.forEach(function (p) { p.title.style.translate = p.photo.style.translate = ''; });
      return;
    }
    // station positions on the dial: 1/6, 3/6 and 5/6
    var pos = 0;
    for (var k = 0; k < at.length - 1; k++) {
      pos += Math.max(0, Math.min(1, (y - at[k]) / (at[k + 1] - at[k])));
    }
    var x = (1 + 2 * pos) / 6 * box.width;
    if (!MD.paused) x += Math.sin(time / 37) * Math.sin(time / 91) * level * 14;
    needle.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
    parts.forEach(function (p, i) {
      var t = Math.max(-1, Math.min(1, (y - at[i]) / vh));
      p.title.style.translate = '0 ' + (Math.abs(t) * 36).toFixed(1) + 'px';
      p.photo.style.translate = '0 ' + (-t * (box.width > vh ? 80 : 30)).toFixed(1) + 'px';
    });
  }

  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      window.scrollTo({ top: Math.round(starts()[i]), behavior: MD.reduced ? 'auto' : 'smooth' });
      if (window.history.replaceState) history.replaceState(null, '', a.getAttribute('href'));
    });
  });

  function layout() {
    section.classList.add('is-fitted');
    parts.forEach(fit);
    buildTicks();
    update(0, 0);
  }
  var split = false;
  function start() {
    layout();
    if (split) return;
    split = true;
    parts.forEach(function (p) {
      if (MD.reduced) splitStill(p.title); else MD.swell(p.title, p.w, p.w + SWELL);
    });
    layout();
  }
  // measure with the real font; do not wait for ever if it never arrives
  if (document.fonts && document.fonts.load) {
    var ready = function () { start(); layout(); };
    document.fonts.load('850 100px Archivo').then(ready, ready);
    document.fonts.ready.then(function () { if (split) layout(); });
  } else start();

  var lastWidth = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth !== lastWidth) {
      lastWidth = window.innerWidth;
      // a new shape of screen may want another width of letter before they are split
      parts.forEach(function (p) { if (!split) p.w = 0; });
    }
    layout();
  });

  if (MD.reduced) window.addEventListener('scroll', function () { update(0, 0); }, { passive: true });
  else MD.onFrame(function (f) { update(f.level, f.time); });
})();
