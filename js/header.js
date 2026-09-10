// `useNativeScroll` is false when Lenis is driving the page (main.js wires
// `ci.lenis.on('scroll', ...)` to call the returned `onScroll` itself in that
// case). Only fall back to a native `scroll` listener when Lenis is absent
// (reduced-motion path) — otherwise both would fire onScroll once per frame.
export function initHeader({ useNativeScroll = true } = {}) {
  const header = document.getElementById('header');
  const toggle = document.getElementById('menu-toggle');
  let last = 0;
  const onScroll = (y) => {
    if (header.classList.contains('is-open')) return;
    header.classList.toggle('is-hidden', y > 120 && y > last);
    last = y;
  };
  if (useNativeScroll) window.addEventListener('scroll', () => onScroll(scrollY), { passive: true });
  toggle.addEventListener('click', () => {
    const open = header.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.style.overflow = open ? 'hidden' : '';
  });
  header.querySelectorAll('.header__nav a').forEach(a => a.addEventListener('click', () => {
    header.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menu'); document.body.style.overflow = '';
  }));
  return { onScroll };
}
