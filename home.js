// The example is local to this page. It never reads or stores user conversations.
(() => {
  const entries = [...document.querySelectorAll('.tree .entry')];
  const pages = document.querySelectorAll('.sample-page');
  const save = document.querySelector('#save');
  const filter = document.querySelector('#filter');
  const empty = document.querySelector('.tree .empty');
  const isSaved = (entry) => entry.dataset.saved === 'true';
  let selected = entries.findIndex((entry) => entry.getAttribute('aria-current') === 'true');
  let onlySaved = false;

  function render() {
    const firstSaved = entries.findIndex(isSaved);
    if (onlySaved && firstSaved >= 0 && !isSaved(entries[selected])) selected = firstSaved;
    entries.forEach((entry, index) => {
      entry.hidden = onlySaved && !isSaved(entry);
      entry.setAttribute('aria-current', index === selected);
      pages[index].hidden = index !== selected;
    });
    empty.hidden = !onlySaved || firstSaved >= 0;
    save.setAttribute('aria-pressed', isSaved(entries[selected]));
    filter.setAttribute('aria-pressed', onlySaved);
  }

  entries.forEach((entry, index) => {
    entry.addEventListener('click', () => {
      selected = index;
      render();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        pages[index].animate(
          [
            { opacity: 0.4, transform: 'translateY(5px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 210 },
        );
      }
    });
  });
  save.addEventListener('click', () => {
    entries[selected].dataset.saved = String(!isSaved(entries[selected]));
    render();
  });
  filter.addEventListener('click', () => {
    onlySaved = !onlySaved;
    render();
  });

  const dialog = document.querySelector('dialog');
  const video = dialog.querySelector('video');
  document.querySelector('#play').addEventListener('click', (event) => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    video.currentTime = 0;
    video.play().catch(() => {}); // Native playback controls remain available.
  });
  dialog.querySelector('#close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => video.pause());
})();
