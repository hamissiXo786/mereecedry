// Message room: the swelling title, her bounce, the meter in the button and the email line.
(function () {
  var room = document.getElementById('message');
  var cta = room.querySelector('.cta');
  var cell = room.querySelector('.email');
  var art = room.querySelector('.message-art');
  var img = art.querySelector('img');
  var timer = 0;

  MD.swell(room.querySelector('.message-title'), 68, 88);

  // wrap the words so the bars can sit behind them
  var words = document.createElement('span');
  words.className = 'cta-text';
  words.textContent = cta.textContent;
  var meter = document.createElement('span');
  meter.className = 'cta-levels';
  meter.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < 24; i++) {
    var bar = meter.appendChild(document.createElement('i'));
    // uneven tops, but never low enough to reach the words
    bar.style.setProperty('--peak', (0.8 + 0.2 * Math.abs(Math.sin(i * 1.7))).toFixed(3));
    bar.style.setProperty('--delay', (Math.abs(Math.sin(i * 0.9)) * 0.12).toFixed(3) + 's');
  }
  cta.textContent = '';
  cta.appendChild(meter);
  cta.appendChild(words);

  // She bounces with the volume and sways a little. Both keep her feet on the floor.
  var visible = !window.IntersectionObserver;
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
    }).observe(art);
  }
  MD.onFrame(function (f) {
    if (!visible) return;
    var scale = 1 + 0.03 * f.level * (0.75 + 0.25 * Math.sin(f.time / 110));
    var sway = f.paused ? 0 : 0.6 * Math.sin(f.time / 1400);
    img.style.transform = 'skewX(' + sway.toFixed(3) + 'deg) scale(' + scale.toFixed(4) + ')';
  });

  function selectText(node) {
    var range = document.createRange();
    range.selectNodeContents(node);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  // Hidden until there is an address: a gap in public looks unfinished.
  function renderContact() {
    var email = window.MD_CONTENT.email;
    clearTimeout(timer);
    cell.textContent = '';
    cell.hidden = !email;
    if (!email) return;

    var address = document.createElement('span');
    address.className = 'address';
    address.textContent = email;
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
    cell.appendChild(address);
    cell.appendChild(button);
  }

  window.renderContact = renderContact;
  renderContact();
})();
