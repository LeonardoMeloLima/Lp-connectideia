import { initHeader } from './header.js';
import { reducedMotion, isDesktop, canWebGL } from './env.js';
import { initDiagnostico } from './diagnostico.js';
import { initFaq } from './faq.js';

const ACTS = {
  hero: () => import('./acts/hero.js'),
  ideia: () => import('./acts/ideia.js'),
  processo: () => import('./acts/processo.js'),
  solucoes: () => import('./acts/solucoes.js'),
  cases: () => import('./acts/cases.js'),
  publico: () => import('./acts/publico.js'),
  cta: () => import('./acts/cta.js'),
};

const ci = (window.__ci = { reduced: reducedMotion(), desktop: isDesktop(), webgl: canWebGL() });
gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
CustomEase.create('ci', '0.16, 1, 0.3, 1');
gsap.defaults({ ease: 'ci', duration: 1 });
ci.mm = gsap.matchMedia();

if (!ci.reduced) {
  ci.lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  ci.lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => ci.lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const href = a.getAttribute('href');
    if (href.length < 2) return;                 // "#" sozinho: deixa o browser tratar
    let t = null; try { t = document.querySelector(href); } catch { return; }
    if (!t) return;
    e.preventDefault(); ci.lenis.scrollTo(t, { offset: 0, duration: 1.4 });
  }));
}

ci.header = initHeader({ useNativeScroll: !ci.lenis });
ci.lenis?.on('scroll', ({ scroll }) => ci.header.onScroll(scroll));
initDiagnostico(ci);
initFaq();

// bússola
const compass = document.getElementById('compass');
document.querySelectorAll('.act[data-act]').forEach(sec => {
  ScrollTrigger.create({
    trigger: sec,
    start: () => Math.max(0, sec.offsetTop - innerHeight * 0.5),
    // Math.max(1, ...) (not 0): start and end must never be equal, or GSAP
    // treats the trigger as zero-height and never fires onToggle for it. A
    // very short first section combined with a tall innerHeight can drive
    // the raw expression below 0, so clamp to 1 — the smallest end value
    // that still differs from a start already clamped to 0 above.
    end: () => Math.max(1, sec.offsetTop + sec.offsetHeight - innerHeight * 0.5),
    onToggle: s => { if (s.isActive) compass.textContent = `${sec.dataset.act} / 06`; },
  });
});

// bússola: esconder ao entrar no FAQ/rodapé (sem data-act, fica fora da contagem
// de atos, e colide visualmente com o copyright do footer logo abaixo dele)
const faqSection = document.getElementById('faq');
if (faqSection) {
  ScrollTrigger.create({
    trigger: faqSection,
    start: 'top 80%',
    end: 'bottom bottom',
    onEnter: () => compass.classList.add('is-hidden'),
    onLeaveBack: () => compass.classList.remove('is-hidden'),
  });
}

// revelação genérica
if (!ci.reduced) {
  gsap.utils.toArray('.reveal').forEach(el => {
    gsap.from(el, { y: 40, opacity: 0, duration: 1.2, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });
}

// atos
await document.fonts.ready;
for (const [id, load] of Object.entries(ACTS)) {
  const section = document.getElementById(id);
  if (!section) continue;
  try { const mod = await load(); await mod.init(section, ci); }
  catch (e) { console.error(`[act ${id}]`, e); }
}
// Lenis recalculates its scroll `limit` via ResizeObserver (autoResize:true),
// which fires async on the next frame after a DOM/size change — not
// synchronously. Acts that mount WebGL canvases (hero, cta) load their module
// from a CDN and resize their canvas after construction, so by the time this
// line runs the observer may not have caught up yet: a scrollTo() issued right
// after boot could clamp against a stale, too-small limit. Force it here,
// synchronously, before the refresh that already re-measures ScrollTrigger.
ci.lenis?.resize();
ScrollTrigger.refresh();
