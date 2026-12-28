(() => {
  const figure = document.querySelector('.hero figure');
  const film = figure.querySelector('.ride');
  const toggle = figure.querySelector('.film-toggle');
  const viewer = document.querySelector('dialog');
  const largeFilm = viewer.querySelector('video');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let requested = !motion.matches;
  let visible = false;

  function label() {
    const playing = !film.paused && !film.ended;
    toggle.setAttribute('aria-label', playing ? toggle.dataset.pause : toggle.dataset.play);
    toggle.title = toggle.getAttribute('aria-label');
    toggle.querySelector('path').setAttribute('d', playing
      ? 'M5 3h3.5v14H5zm6.5 0H15v14h-3.5z' : 'M5 2.5 17 10 5 17.5Z');
  }
  function sync() {
    if (!requested || !visible || document.hidden || viewer.open) {
      film.pause();
      return;
    }
    film.muted = true;
    film.play().catch(() => {
      if (film.paused && visible && !document.hidden && !viewer.open) {
        requested = false;
        label();
      }
    });
  }
  film.addEventListener('play', label);
  film.addEventListener('pause', label);
  film.addEventListener('ended', () => { requested = false; label(); });
  toggle.addEventListener('click', () => {
    requested = film.paused || film.ended;
    if (requested && film.ended) film.currentTime = 0;
    sync();
  });
  toggle.hidden = false;
  label();
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', () => { requested = !motion.matches; sync(); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }, { threshold: 0.3 }).observe(figure);

  const tv = figure.querySelector('.tv');
  document.querySelectorAll('.phone').forEach(phone => {
    const image = phone.querySelector('img');
    const modes = phone.querySelectorAll('[data-layout]');
    modes.forEach(button => button.addEventListener('click', () => {
      modes.forEach(mode => mode.setAttribute('aria-pressed', String(mode === button)));
      image.src = button.dataset.src;
      image.alt = button.dataset.alt;
    }));
  });
  document.querySelectorAll('.tv,.phone-shot').forEach(button => button.addEventListener('click', () => {
    const image = viewer.querySelector('img');
    const source = button.querySelector('img');
    image.src = source.src;
    image.alt = source.alt;
    viewer.classList.toggle('portrait', button !== tv);
    const playFilm = button === tv;
    image.hidden = playFilm;
    largeFilm.hidden = !playFilm;
    viewer.showModal();
    if (playFilm) {
      if (!largeFilm.hasAttribute('src')) largeFilm.src = film.src;
      largeFilm.muted = true;
      largeFilm.currentTime = film.ended ? 0 : film.currentTime;
      largeFilm.play().catch(() => {});
    }
    sync();
  }));
  viewer.addEventListener('close', () => {
    if (!largeFilm.hidden) {
      if (largeFilm.ended || (largeFilm.paused && largeFilm.currentTime > 0)) requested = false;
      largeFilm.pause();
      if (film.readyState && largeFilm.readyState) film.currentTime = largeFilm.ended ? 0 : largeFilm.currentTime;
    }
    sync();
  });
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  document.querySelectorAll('header [data-nav-scroller]').forEach(scroller => {
    const active = scroller.querySelector('[aria-current="page"], [aria-current="true"], .active');
    if (active && scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = Math.max(0, active.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2);
    }
  });
})();
