(() => {
  const figure = document.querySelector('.hero figure');
  const screen = figure.querySelector('#screen');
  const caption = figure.querySelector('figcaption');
  const controls = Array.from(figure.querySelectorAll('[data-image]'));
  const rotation = figure.querySelector('.rotation');
  const viewer = document.querySelector('dialog');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let rotating = !motion.matches;
  let visible = false;
  let hovered = false;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (rotating && visible && !hovered && !document.hidden && !viewer.open) {
      timer = setTimeout(() => show(index + 1), 6200);
    }
  }
  function show(next) {
    index = (next + controls.length) % controls.length;
    const current = controls[index];
    controls.forEach(button => button.setAttribute('aria-pressed', String(button === current)));
    screen.src = current.dataset.image;
    screen.alt = current.dataset.description;
    caption.textContent = 'Apple TV · ' + screen.alt;
    schedule();
  }
  function rotate(enabled) {
    rotating = enabled;
    const label = enabled ? rotation.dataset.stop : rotation.dataset.start;
    rotation.setAttribute('aria-label', label);
    rotation.title = label;
    rotation.querySelector('path').setAttribute('d', enabled
      ? 'M5 3h3.5v14H5zm6.5 0H15v14h-3.5z' : 'M5 2.5 17 10 5 17.5Z');
    caption.setAttribute('aria-live', enabled ? 'off' : 'polite');
    schedule();
  }
  rotation.hidden = false;
  rotation.addEventListener('click', () => rotate(!rotating));
  controls.forEach((button, i) => button.addEventListener('click', () => {
    rotate(false);
    show(i);
  }));
  figure.addEventListener('keydown', event => {
    if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    rotate(false);
    show(index + (event.key === 'ArrowRight' ? 1 : -1));
    controls[index].focus({preventScroll: true});
  });
  figure.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible') && event.target !== rotation) rotate(false);
  });
  figure.addEventListener('mouseenter', () => { hovered = true; schedule(); });
  figure.addEventListener('mouseleave', () => { hovered = false; schedule(); });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => rotate(!motion.matches));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, {threshold: 0.3}).observe(figure);
  rotate(rotating);

  let start;
  let swiped = false;
  const tv = figure.querySelector('.tv');
  tv.addEventListener('pointerdown', event => {
    swiped = false;
    start = [event.clientX, event.clientY];
    tv.setPointerCapture(event.pointerId);
  });
  tv.addEventListener('pointercancel', () => { start = null; });
  tv.addEventListener('pointerup', event => {
    if (!start) return;
    const dx = event.clientX - start[0];
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(event.clientY - start[1])) {
      swiped = true;
      rotate(false);
      show(index + (dx < 0 ? 1 : -1));
    }
    start = null;
  });
  document.querySelectorAll('.phone').forEach(phone => {
    const image = phone.querySelector('img');
    const modes = phone.querySelectorAll('[data-layout]');
    modes.forEach(button => button.addEventListener('click', () => {
      modes.forEach(mode => mode.setAttribute('aria-pressed', String(mode === button)));
      image.src = button.dataset.src;
      image.alt = button.dataset.alt;
    }));
  });
  document.querySelectorAll('.tv,.phone-shot').forEach(button => button.addEventListener('click', event => {
    if (button === tv && swiped && event.detail) return;
    const image = viewer.querySelector('img');
    const source = button.querySelector('img');
    image.src = source.src;
    image.alt = source.alt;
    viewer.classList.toggle('portrait', button !== tv);
    viewer.showModal();
    schedule();
  }));
  viewer.addEventListener('close', schedule);
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  document.querySelectorAll('header [data-nav-scroller]').forEach(scroller => {
    const active = scroller.querySelector('[aria-current="page"], [aria-current="true"], .active');
    if (active && scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = Math.max(0, active.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2);
    }
  });
})();
