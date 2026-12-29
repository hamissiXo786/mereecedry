// Top bar: shown once the hero has left the screen, with the current room marked.
(function () {
  var bar = document.getElementById('topbar');
  var hero = document.getElementById('hero');
  var burger = document.getElementById('burger');
  var rooms = [].map.call(document.querySelectorAll('section[id]'), function (section) {
    return { el: section, link: bar.querySelector('a[href="#' + section.id + '"]') };
  });

  function update() {
    // 40px: the burger's bars sit about there, and are cream, so the dark bar
    // has to be behind them before a bright room is.
    var shown = hero.getBoundingClientRect().bottom <= 40;
    bar.classList.toggle('is-shown', shown);
    burger.classList.toggle('in-bar', shown);

    // the current room is the last one to have passed the middle of the screen
    var current = null;
    rooms.forEach(function (room) {
      if (room.el.getBoundingClientRect().top <= window.innerHeight / 2) current = room;
    });
    rooms.forEach(function (room) {
      if (!room.link) return;
      if (room === current) room.link.setAttribute('aria-current', 'true');
      else room.link.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  update();
})();
