(() => {
  const header = document.querySelector('.demo-header');
  const toggle = header.querySelector('button');
  const open = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = value => toggle.setAttribute('aria-expanded', String(value));
  toggle.addEventListener('click', () => setOpen(!open()));
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setOpen(false);
  });
  header.addEventListener('keydown', event => {
    if (open() && event.key === 'Escape') {
      setOpen(false);
      toggle.focus();
    }
  });
  matchMedia('(max-width:960px)').addEventListener('change', () => setOpen(false));
})();
