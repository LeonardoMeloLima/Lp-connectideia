export async function init(section, ci) {
  const steps = gsap.utils.toArray('.processo__step', section);
  const paths = gsap.utils.toArray('.bp', section);
  const setActive = i => steps.forEach((s, k) => s.classList.toggle('is-active', k === i));

  ci.mm.add('(min-width: 900px)', () => {
    if (ci.reduced) { paths.forEach(p => gsap.set(p, { strokeDashoffset: 0 })); return; }
    const tl = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top top', end: '+=400%', pin: true, scrub: true, refreshPriority: 1,
      onUpdate: s => setActive(Math.min(3, Math.floor(s.progress * 4))) } });
    tl.to(paths, { strokeDashoffset: 0, ease: 'none', stagger: .15, duration: 1 });
    // finding 3 (final review): no manual `tl.scrollTrigger.kill()` here —
    // gsap.matchMedia() already reverts everything created inside this
    // context (including the pinned ScrollTrigger) when the media query no
    // longer matches. Manually killing it corrupts that bookkeeping and the
    // pin never comes back on a later desktop -> mobile -> desktop resize.
  });

  ci.mm.add('(max-width: 899px)', () => {
    steps.forEach(s => s.classList.add('is-active'));
    if (!ci.reduced) gsap.from(steps, { opacity: 0, y: 30, stagger: .15, scrollTrigger: { trigger: section, start: 'top 90%', once: true } });
  });
}
