(function () {
  var burger = document.getElementById('burger');

  // Ink hamburger once the hero has scrolled out of view. The -1px margin stops a
  // hero that only touches the top edge from counting as still in view.
  new IntersectionObserver(function (entries) {
    burger.classList.toggle('on-light', !entries[entries.length - 1].isIntersecting);
  }, { threshold: 0, rootMargin: '-1px 0px 0px 0px' }).observe(document.getElementById('hero'));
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
    node.appendChild(el('p', 'plate', plate(i)));
    [['title', photo.caption, 'Caption to come'],
     ['meta', photo.place, 'Place to come'],
     ['meta', photo.year, 'Year to confirm']].forEach(function (f) {
      node.appendChild(el('p', f[1] ? f[0] : f[0] + ' to-add', String(f[1] || f[2])));
    });
  }

  // Same label inside a button, where only phrasing content is allowed.
  function spanLabel(photo, i) {
    var label = el('span', 'wall-label');
    fillLabel(label, photo, i);
    return label;
  }

  function renderGallery(list, root) {
    photos = list || [];
    hang = root;
    root.textContent = '';

    if (!photos.length) {
      for (var n = 0; n < 6; n++) {
        var work = el('div', 'work');
        var frame = el('div', 'frame');
        frame.appendChild(el('div', 'placeholder', 'Photo to come'));
        work.appendChild(frame);
        work.appendChild(spanLabel({}, n));
        root.appendChild(work);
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
      root.appendChild(button);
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
    if (box.hidden) return;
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
