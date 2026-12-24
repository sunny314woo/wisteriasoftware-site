(() => {
  const root = document.querySelector('.ib');
  const dialog = root.querySelector('dialog');
  const guide = dialog.querySelector('iframe');
  const zoom = dialog.querySelector('.ib-large');
  const choices = root.querySelectorAll('[data-scene]');
  const screens = root.querySelectorAll('[data-screen]');
  const language = () => document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  const active = () => root.querySelector('.ib-frame img:not([hidden])');
  const query = root.querySelector('.ib-query input');
  const hits = [...root.querySelectorAll('.ib-hit')];
  const install = root.querySelector('#install');
  document.querySelector('header a[href$="#install"]')?.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    install.click();
  });

  function filterChats() {
    const term = query.value.trim().toLowerCase();
    let matched = false;
    for (const hit of hits) {
      const title = hit.querySelector('strong');
      const excerpt = hit.querySelector('p');
      for (const el of [title, excerpt]) {
        const text = el.textContent;
        const index = term ? text.toLowerCase().indexOf(term) : -1;
        if (index < 0) {
          el.textContent = text;
        } else {
          const mark = document.createElement('mark');
          mark.textContent = text.slice(index, index + term.length);
          el.replaceChildren(text.slice(0, index), mark, text.slice(index + term.length));
        }
      }
      hit.hidden = !hit.textContent.toLowerCase().includes(term);
      hit.open = !hit.hidden && !!excerpt.querySelector('mark') && !title.querySelector('mark');
      matched ||= !hit.hidden;
    }
    root.querySelector('.ib-empty').hidden = matched;
  }
  query.addEventListener('input', filterChats);
  for (const button of root.querySelectorAll('.ib-examples button')) {
    button.addEventListener('click', () => {
      query.value = button.textContent;
      filterChats();
    });
  }
  function localize() {
    query.value = query.defaultValue;
    filterChats();
    root.querySelector('[data-example]').href = 'https://wisteriasoftware.uk/' + (language() === 'zh' ? 'democn' : 'demo');
    for (const img of screens) img.src = 'asset/inbox/' + img.dataset.screen + '-' + language() + '.webp';
    const staticZhRoutes = new Set(['/privacy', '/inbox-terms', '/support', '/product', '/outlinesave', '/outline-pro', '/inbox', '/terms', '/refund']);
    for (const link of root.querySelectorAll('.ib-legal a, .ib-extension a.ib-next:not([data-example])')) {
      const url = new URL(link.href);
      const cleanPath = url.pathname.replace(/^\/zh-Hans/, '').replace(/\.html$/, '') || '/';
      url.searchParams.delete('lang');
      if (staticZhRoutes.has(cleanPath)) {
        url.pathname = language() === 'zh' ? '/zh-Hans' + cleanPath : cleanPath;
      }
      link.href = url.pathname + url.search + url.hash;
    }
    for (const link of root.querySelectorAll('[data-guide]')) link.href = 'asset/inbox/start.html?lang=' + language();
  }
  localize();
  new MutationObserver(localize).observe(document.documentElement, {attributes:true,attributeFilter:['lang']});
  choices.forEach(btn => btn.addEventListener('click', () => {
    choices.forEach(c => c.setAttribute('aria-pressed', String(c === btn)));
    screens.forEach(img => {img.hidden = img.dataset.screen !== btn.dataset.scene});
  }));
  root.querySelector('.ib-frame').addEventListener('click', () => {
    const img = new Image();
    img.src = active().src;
    img.alt = active().alt;
    zoom.replaceChildren(img);
    zoom.hidden = false;
    dialog.setAttribute('aria-label',img.alt);
    dialog.showModal();
    zoom.scrollLeft = (zoom.scrollWidth - zoom.clientWidth) / 2;
  });
  for (const link of root.querySelectorAll('[data-guide]')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || !dialog.showModal) return;
      event.preventDefault();
      guide.src = link.href;
      guide.hidden = false;
      dialog.setAttribute('aria-label',guide.title);
      dialog.showModal();
    });
  }
  // Once focus enters the embedded guide, Escape stays in the child document.
  guide.addEventListener('load', () => {
    guide.contentDocument?.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !dialog.open) return;
      event.preventDefault();
      dialog.close();
    });
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {if (e.target === dialog) dialog.close()});
  dialog.addEventListener('close', () => {
    guide.removeAttribute('src');
    guide.hidden = zoom.hidden = true;
    zoom.replaceChildren();
  });
})();
