export function initFaq() {
  const items = [...document.querySelectorAll('.faq__item')];
  items.forEach(d => d.addEventListener('toggle', () => {
    if (d.open) items.forEach(o => { if (o !== d && o.open) o.open = false; });
  }));
}
