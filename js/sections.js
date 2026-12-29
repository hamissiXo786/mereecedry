(function () {
  var burger = document.getElementById('burger');

  // Fill the hamburger as soon as the rooms under the hero reach its bars, which
  // sit midway down the button. offsetTop is unusable where the button is hidden, so
  // read the CSS top (safe area included) and add half of the 40px height.
  var middle = Math.round((parseFloat(getComputedStyle(burger).top) || 18) + 20);
  new IntersectionObserver(function (entries) {
    burger.classList.toggle('past-hero', !entries[entries.length - 1].isIntersecting);
  }, { threshold: 0, rootMargin: '-' + middle + 'px 0px 0px 0px' }).observe(document.getElementById('hero'));
})();

// Fade and rise on first view. Without this script, or under reduced motion,
// nothing is ever hidden.
(function () {
  if (!window.IntersectionObserver ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var seen = new WeakSet();
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      // the first report shows anything already on screen, however little
      var first = !seen.has(entry.target);
      seen.add(entry.target);
      if (entry.intersectionRatio >= 0.15 || (first && entry.isIntersecting)) {
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: [0, 0.15] });

  window.observeReveal = function (node) { observer.observe(node); };
  document.querySelectorAll('.reveal').forEach(window.observeReveal);
  document.documentElement.classList.add('js-reveal');
})();

// Email row of the Message room.
(function () {
  var timer = 0;

  function selectText(node) {
    var range = document.createRange();
    range.selectNodeContents(node);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function renderContact() {
    var cell = document.querySelector('#message .email');
    var email = window.MD_CONTENT.email;
    var address = document.createElement('span');
    address.className = email ? 'address' : 'to-add';
    address.textContent = email || 'Email to add';
    clearTimeout(timer);
    cell.textContent = '';
    cell.appendChild(address);
    if (!email) return;

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy';
    button.textContent = 'Copy';
    button.addEventListener('click', function () {
      var fallback = function () { selectText(address); };
      if (!navigator.clipboard) return fallback();
      navigator.clipboard.writeText(email).then(function () {
        button.textContent = 'Copied';
        clearTimeout(timer);
        timer = setTimeout(function () { button.textContent = 'Copy'; }, 2000);
      }, fallback);
    });
    cell.appendChild(button);
  }

  window.renderContact = renderContact;
  renderContact();
})();

// Gallery hang and full-screen viewer.
(function () {
  var box = document.getElementById('lightbox');
  var image = box.querySelector('.lightbox-img');
  var label = box.querySelector('.wall-label');
  var closeBtn = box.querySelector('.lightbox-close');
  var photos = [];
  var hang = null;
  var current = 0;
  var opener = null;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // Story holds Plate 01, so the gallery starts at 02.
  function plate(i) {
    return 'Plate ' + String(i + 2).padStart(2, '0');
  }

  function altFor(i) {
    return photos[i].alt || photos[i].caption || 'Photograph, ' + plate(i);
  }

  // Wall label built only from the photo's own fields; a gap says so.
  function fillLabel(node, photo, i) {
    node.textContent = '';
    node.appendChild(el('span', 'plate', plate(i)));
    [['title', photo.caption, 'Caption to come'],
     ['meta', photo.place, 'Place to come'],
     ['meta', photo.year, 'Year to confirm']].forEach(function (f) {
      node.appendChild(el('span', f[1] ? f[0] : f[0] + ' to-add', String(f[1] || f[2])));
    });
  }

  // Labels are built from spans throughout: inside a plate button only phrasing
  // content is allowed.
  function spanLabel(photo, i) {
    var label = el('span', 'wall-label');
    fillLabel(label, photo, i);
    return label;
  }

  function hangWork(root, node) {
    node.classList.add('reveal');
    root.appendChild(node);
    if (window.observeReveal) window.observeReveal(node);
  }

  function renderGallery(list, root) {
    photos = list || [];
    hang = root;
    root.textContent = '';
    root.classList.toggle('hang--empty', !photos.length);

    if (!photos.length) {
      for (var n = 0; n < 4; n++) {
        var work = el('div', 'work');
        var frame = el('div', 'frame');
        frame.appendChild(el('div', 'placeholder', 'Photo to come'));
        work.appendChild(frame);
        // the frame already says the photo is to come
        var tag = el('span', 'wall-label');
        tag.appendChild(el('span', 'plate', plate(n)));
        work.appendChild(tag);
        hangWork(root, work);
      }
      return;
    }

    photos.forEach(function (photo, i) {
      var button = el('button', 'plate-btn');
      button.type = 'button';
      button.dataset.index = i;
      var frame = el('span', 'frame');
      var clip = el('span', 'clip');
      var img = el('img');
      img.loading = 'lazy';
      img.alt = altFor(i);
      img.src = photo.src;
      clip.appendChild(img);
      frame.appendChild(clip);
      button.appendChild(frame);
      button.appendChild(spanLabel(photo, i));
      button.addEventListener('click', function () { openLightbox(i); });
      hangWork(root, button);
    });
  }

  function show(i) {
    current = (i + photos.length) % photos.length;
    image.src = photos[current].src;
    image.alt = altFor(current);
    fillLabel(label, photos[current], current);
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

  closeBtn.addEventListener('click', closeLightbox);
  box.querySelector('.lightbox-prev').addEventListener('click', function () { show(current - 1); });
  box.querySelector('.lightbox-next').addEventListener('click', function () { show(current + 1); });

  document.addEventListener('keydown', function (e) {
    // modified keys belong to the browser (Alt+Left is Back)
    if (box.hidden || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      show(current + (e.key === 'ArrowLeft' ? -1 : 1));
    } else if (e.key === 'Tab') {
      // keep focus on the viewer's own buttons
      e.preventDefault();
      var buttons = Array.prototype.slice.call(box.querySelectorAll('button'));
      var at = buttons.indexOf(document.activeElement);
      var step = e.shiftKey ? -1 : 1;
      var next = at < 0 ? 0 : (at + step + buttons.length) % buttons.length;
      buttons[next].focus();
    }
  });

  window.renderGallery = renderGallery;
  window.openLightbox = openLightbox;
  window.closeLightbox = closeLightbox;

  renderGallery(window.MD_CONTENT.photos, document.querySelector('#gallery .hang'));
})();
