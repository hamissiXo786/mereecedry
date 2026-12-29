// Gallery: a wall of her in drifting columns, and the full-screen viewer.
(function () {
  var MD = window.MD;
  var room = document.getElementById('gallery');
  var box = document.getElementById('lightbox');
  var image = box.querySelector('.lightbox-img');
  var label = box.querySelector('.wall-label');
  var closeBtn = box.querySelector('.lightbox-close');
  var SHAPE = 463 / 345;               // height over width of her photos
  var GAP = 12;
  var CAP = 480;                       // never show a photo wider than this
  var photos = [];
  var items = [];
  var hang = null;
  var cols = 0, amp = 0;
  var current = 0;
  var opener = null;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function altFor(i) {
    return photos[i].alt || photos[i].caption || 'Photograph ' + (i + 1);
  }

  // Photos stay in reading order in the DOM; the grid places each in its column.
  // Columns with a photo fewer get taller crops, so the wall ends without holes.
  function layout() {
    if (!hang || !items.length) return;
    var w = window.innerWidth;
    cols = w >= 1800 ? 5 : w >= 1100 ? 4 : w >= 700 ? 3 : 2;
    cols = Math.max(cols, Math.ceil((hang.clientWidth + GAP) / (CAP + GAP)));
    var width = (hang.clientWidth - GAP * (cols - 1)) / cols;
    // touch screens carry a caption line under each photo
    var line = window.matchMedia('(hover: none)').matches ? 30 : 0;
    var tall = items.length / cols * (width * SHAPE + line + GAP);
    // a little unevenness, so the bottom edge stays ragged even when still
    var ragged = [1, 0.95, 0.985, 0.935, 0.97, 0.945];
    items.forEach(function (item, i) {
      var c = i % cols;
      var count = Math.floor(items.length / cols) + (c < items.length % cols ? 1 : 0);
      var height = Math.min(tall * ragged[c % ragged.length] / count, CAP * SHAPE + line + GAP);
      item.style.height = (height - GAP).toFixed(1) + 'px';
      item.style.setProperty('--col', c);
    });
    // each column is its own stack
    var bottoms = [];
    items.forEach(function (item, i) {
      var c = i % cols;
      var top = bottoms[c] || 0;
      item.style.top = top + 'px';
      item.style.left = (c * (width + GAP)).toFixed(2) + 'px';
      item.style.width = width.toFixed(2) + 'px';
      bottoms[c] = top + parseFloat(item.style.height) + GAP;
    });
    hang.style.height = (Math.max.apply(null, bottoms) - GAP).toFixed(1) + 'px';
    // about 12vh each way, less on narrow screens so the title is not buried
    amp = MD.reduced ? 0 : Math.round(Math.min(window.innerHeight * 0.12, w * 0.14));
    room.style.setProperty('--amp', amp + 'px');
    drift();
  }

  // Neighbouring columns move against each other as the room crosses the screen.
  function drift() {
    if (!amp) return;
    var r = hang.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = Math.max(-1, Math.min(1, (vh - r.top) / (r.height + vh) * 2 - 1));
    items.forEach(function (item, i) {
      var y = (i % cols % 2 ? 1 : -1) * p * amp;
      item.style.translate = '0 ' + y.toFixed(1) + 'px';
    });
  }

  function renderGallery(list, root) {
    photos = list || [];
    hang = root;
    root.textContent = '';
    items = photos.map(function (photo, i) {
      var button = el('button', 'photo');
      button.type = 'button';
      button.dataset.index = i;
      var clip = el('span', 'clip');
      var img = el('img');
      img.loading = 'lazy';
      img.width = 345;
      img.height = 463;
      img.alt = altFor(i);
      img.src = photo.src;
      clip.appendChild(img);
      button.appendChild(clip);
      if (photo.caption) button.appendChild(el('span', 'cap', photo.caption));
      button.addEventListener('click', function () { openLightbox(i); });
      root.appendChild(button);
      return button;
    });
    layout();
    items.forEach(MD.enter);
  }

  function show(i, direction) {
    current = (i + photos.length) % photos.length;
    image.src = photos[current].src;
    image.alt = altFor(current);
    label.textContent = '';
    if (photos[current].caption) label.appendChild(el('span', 'title', photos[current].caption));
    label.appendChild(el('span', 'count', (current + 1) + ' of ' + photos.length));
    // the new photo comes in from the side you are heading to
    if (direction && !MD.reduced && image.animate) {
      image.animate([{ transform: 'translateX(' + direction * 90 + 'px)', opacity: 0 },
        { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }
  }

  function openLightbox(index) {
    if (!photos[index]) return;
    opener = hang.querySelector('[data-index="' + index + '"]');
    show(index);
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function closeLightbox() {
    if (box.hidden) return;
    box.hidden = true;
    document.body.style.overflow = '';
    if (opener) opener.focus();
  }

  function prev() { show(current - 1, -1); }
  function next() { show(current + 1, 1); }

  closeBtn.addEventListener('click', closeLightbox);
  box.querySelector('.lightbox-prev').addEventListener('click', prev);
  box.querySelector('.lightbox-next').addEventListener('click', next);

  document.addEventListener('keydown', function (e) {
    // modified keys belong to the browser (Alt+Left is Back)
    if (box.hidden || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      (e.key === 'ArrowLeft' ? prev : next)();
    } else if (e.key === 'Tab') {
      // keep focus on the viewer's own buttons
      e.preventDefault();
      var buttons = Array.prototype.slice.call(box.querySelectorAll('button'));
      var at = buttons.indexOf(document.activeElement);
      var step = e.shiftKey ? -1 : 1;
      buttons[at < 0 ? 0 : (at + step + buttons.length) % buttons.length].focus();
    }
  });

  window.renderGallery = renderGallery;
  window.openLightbox = openLightbox;
  window.closeLightbox = closeLightbox;

  renderGallery(window.MD_CONTENT.photos, room.querySelector('.hang'));
  window.addEventListener('resize', layout);
  MD.onFrame(function () {
    var r = room.getBoundingClientRect();
    if (r.bottom > -amp && r.top < window.innerHeight + amp) drift();
  });
  MD.swell(room.querySelector('.gallery-title'), 86, 104);
})();
