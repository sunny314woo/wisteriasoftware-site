/* Register English page metadata so language switching restores the original. */
(() => {
  const en = window.WISTERIA_I18N_DICTIONARIES.en ||= {};
  en.pages ||= {};
  en.pages['outline-pro.html'] ||= {};
})();

// Compare the displayed USD totals, including any update from Paddle PricePreview.
// Checkout, price selection and the renewal schedule are independent of this label.
(() => {
  if (typeof document === 'undefined') return;
  const badge = document.querySelector('.year-saving');
  if (!badge) return;
  const annual = document.querySelector('.op-price-terms [data-price="annual"]').parentElement;
  const quarterly = document.querySelector('.op-quarterly-total');
  function cents(node) {
    const value = node.querySelector('[data-price]')?.textContent.trim();
    return /^\$\d+\.\d{2}$/.test(value) ? Number(value.slice(1).replace('.', '')) : NaN;
  }
  function refresh() {
    const saving = 4 * cents(quarterly) - cents(annual);
    badge.hidden = !(saving > 0);
    if (!badge.hidden) badge.querySelector('[data-year-saving]').textContent = '$' + (saving / 100).toFixed(2);
  }
  const observer = new MutationObserver(refresh);
  for (const node of [annual, quarterly]) observer.observe(node, { childList: true, subtree: true });
  refresh();
})();
