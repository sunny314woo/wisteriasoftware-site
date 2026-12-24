(() => {
  const toggle = document.querySelector('.demo-header button.language-control');
  toggle.addEventListener('click', () => {
    const chinese = toggle.dataset.language === 'en';
    try { sessionStorage.setItem('wisteria-navigation', chinese ? 'zh-Hans' : 'en'); } catch {}
    location.assign((chinese ? '/democn' : '/demo') + location.search + location.hash);
  });
  document.querySelectorAll('.demo-header [data-nav-scroller]').forEach(scroller => {
    const active = scroller.querySelector('[aria-current="page"], [aria-current="true"], .active');
    if (active && scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = Math.max(0, active.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2);
    }
  });
})();
