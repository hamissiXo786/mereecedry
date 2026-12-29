// Story room: line reveal, the portrait's slow drift, and the two ticker bands.
(function () {
  var MD = window.MD;
  var story = document.getElementById('story');
  var ticker = document.querySelector('.ticker');
  var WORDS = ['TV Host', 'Radio Host', 'MC', 'Multimedia Personality'];

  MD.enter(story.querySelector('.story-title'));

  // She moves slower than the words: up to 60px lower by the time the room has gone past.
  // Only ever downwards, so no gap opens under her; the ticker covers the overlap.
  var art = story.querySelector('.story-art');
  MD.onFrame(function (f) {
    var r = story.getBoundingClientRect();
    if (r.bottom < 0 || r.top > f.vh) return;
    var p = Math.max(0, Math.min(1, (f.vh - r.top) / (f.vh + r.height)));
    art.style.translate = '0 ' + (p * 60).toFixed(1) + 'px';
  });

  // --- ticker ---
  var bands = [].map.call(ticker.querySelectorAll('.ticker-band'), function (el, i) {
    return { el: el, track: el.firstElementChild, way: i ? -1 : 1, x: 0, loop: 0 };
  });

  function run(times) {
    var el = document.createElement('span');
    el.className = 'ticker-run';
    for (var n = 0; n < times; n++) {
      WORDS.forEach(function (word) {
        el.appendChild(document.createElement('span')).textContent = word;
        el.appendChild(document.createElement('i'));
      });
    }
    return el;
  }
  function place(b) {
    if (b.loop) b.x = ((b.x % b.loop) + b.loop) % b.loop;
    b.track.style.transform = 'translateX(' + (-b.x).toFixed(1) + 'px)';
  }
  // Two identical halves, each at least as wide as the band, so the wrap is never seen.
  function fill() {
    bands.forEach(function (b) {
      var one = run(1);
      b.track.textContent = '';
      b.track.appendChild(one);
      var times = Math.max(1, Math.ceil(b.el.offsetWidth / one.getBoundingClientRect().width));
      b.track.textContent = '';
      b.track.appendChild(run(times));
      b.track.appendChild(run(times));
      b.loop = b.track.firstElementChild.getBoundingClientRect().width;
      place(b);
    });
  }
  fill();
  if (document.fonts) document.fonts.ready.then(fill);
  window.addEventListener('resize', fill);

  MD.onFrame(function (f) {
    if (f.paused) return;
    var r = ticker.getBoundingClientRect();
    if (r.bottom < 0 || r.top > f.vh) return;
    var step = (0.035 + f.level * 0.7) * f.dt * f.dir; // px: a stroll at rest, a rush when scrolling
    bands.forEach(function (b) { b.x += step * b.way; place(b); });
  });

  var toggle = ticker.querySelector('.motion-toggle');
  toggle.addEventListener('click', function () {
    MD.setPaused(!MD.paused);
    toggle.setAttribute('aria-pressed', String(MD.paused));
    toggle.textContent = MD.paused ? 'Play motion' : 'Pause motion';
  });
})();
