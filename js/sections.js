(function () {
  var burger = document.getElementById('burger');

  // Ink hamburger once the hero has scrolled out of view. The -1px margin stops a
  // hero that only touches the top edge from counting as still in view.
  new IntersectionObserver(function (entries) {
    burger.classList.toggle('on-light', !entries[entries.length - 1].isIntersecting);
  }, { threshold: 0, rootMargin: '-1px 0px 0px 0px' }).observe(document.getElementById('hero'));
})();
