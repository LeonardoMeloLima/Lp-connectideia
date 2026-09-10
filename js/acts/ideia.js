export async function init(section, ci) {
  if (ci.reduced) return;
  const frags = gsap.utils.toArray('.frag', section);
  frags.forEach(f => {
    const depth = Number(f.dataset.depth);
    gsap.fromTo(f, { yPercent: 60 * depth, rotate: `+=${(depth - .8) * 10}` }, { yPercent: -160 * depth, ease: 'none',
      scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  ci.mm.add('(min-width: 900px)', () => {
    const qx = gsap.quickTo(section.querySelector('.ideia__layers'), 'x', { duration: .8 });
    const qy = gsap.quickTo(section.querySelector('.ideia__layers'), 'y', { duration: .8 });
    const move = e => { qx((e.clientX / innerWidth - .5) * 24); qy((e.clientY / innerHeight - .5) * 24); };
    section.addEventListener('pointermove', move);
    return () => section.removeEventListener('pointermove', move);
  });
  const title = section.querySelector('.ideia__title');
  const split = new SplitText(title, { type: 'words', wordsClass: 'word' });
  gsap.from(split.words, { opacity: 0, y: 30, stagger: .08, duration: 1.2, scrollTrigger: { trigger: title, start: 'top 75%', once: true } });
}
