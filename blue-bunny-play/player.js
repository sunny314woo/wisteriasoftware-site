(() => {
  const screen = document.querySelector('#screen');
  const viewer = document.querySelector('dialog');
  const controls = document.querySelectorAll('[data-image]');
  controls.forEach(control => control.addEventListener('click', () => {
    controls.forEach(other => other.setAttribute('aria-pressed', String(other === control)));
    screen.src = control.dataset.image;
    screen.alt = control.dataset.description;
    document.querySelector('figcaption').textContent = screen.alt;
  }));
  document.querySelector('.tv').addEventListener('click', () => {
    const image = viewer.querySelector('img');
    image.src = screen.src;
    image.alt = screen.alt;
    viewer.showModal();
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  document.querySelectorAll('header [data-nav-scroller]').forEach(scroller => {
    const active = scroller.querySelector('[aria-current="page"], [aria-current="true"], .active');
    if (active && scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = Math.max(0, active.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2);
    }
  });
})();
