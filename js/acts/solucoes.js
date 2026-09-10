export async function init(section, ci) {
  const cards = gsap.utils.toArray('.card', section);
  const setActive = i => cards.forEach((c, k) => c.classList.toggle('is-active', k === i));

  const stack = section.querySelector('.solucoes__stack');

  ci.mm.add('(min-width: 900px)', () => {
    if (ci.reduced) {
      // finding 1 (final review): unstack into the same static vertical
      // layout mobile uses, instead of leaving `.card { position: absolute }`
      // in place — dimming to opacity .5 alone left all 4 cards overlapping
      // in the same box.
      stack.classList.add('is-static');
      gsap.set(cards, { clearProps: 'transform,opacity,filter' });
      setActive(0);
      return () => stack.classList.remove('is-static');
    }
    gsap.set(cards, { z: -800, opacity: 0 });
    gsap.set(cards[0], { z: 0, opacity: 1 });
    setActive(0);
    const tl = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top top', end: '+=400%', pin: true, scrub: true, refreshPriority: 1,
      onUpdate: s => setActive(Math.min(3, Math.floor(s.progress * 4))) } });
    // per-step-back recede: step 1 (just behind the active card) must still
    // read as dim geometry, not as competing text — scale, opacity and blur
    // all deepen together so only the active card's copy stays legible.
    const RECEDE_OPACITY = [0, .18, .08, .04]; // indexed by (i - k): 1, 2, 3 steps back
    cards.forEach((c, i) => {
      if (i === 0) return;
      tl.to(cards.slice(0, i), {
        z: (k) => -160 * (i - k),
        y: (k) => -24 * (i - k),
        scale: (k) => 1 - .06 * (i - k),
        opacity: (k) => RECEDE_OPACITY[Math.min(i - k, 3)],
        filter: (k) => `blur(${1.5 * (i - k)}px)`,
        ease: 'none', duration: 1,
      }, i - 1)
        .fromTo(c, { z: -800, opacity: 0, scale: .82, filter: 'blur(4.5px)' }, { z: 0, opacity: 1, scale: 1, filter: 'blur(0px)', ease: 'none', duration: 1 }, i - 1);
    });
    // finding 3 (final review): no manual `tl.scrollTrigger.kill()` here —
    // gsap.matchMedia() already reverts everything created inside this
    // context (including the pinned ScrollTrigger) when the media query no
    // longer matches. Manually killing it corrupts that bookkeeping and the
    // pin never comes back on a later desktop -> mobile -> desktop resize.
  });

  ci.mm.add('(max-width: 899px)', () => {
    setActive(-1);
    if (!ci.reduced) gsap.from(cards, { y: 40, opacity: 0, stagger: .12, scrollTrigger: { trigger: section, start: 'top 70%', once: true } });
  });
}
