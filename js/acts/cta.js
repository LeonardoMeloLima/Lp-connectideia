export async function init(section, ci) {
  const canvas = section.querySelector('#cta-canvas');
  if (ci.webgl) {
    const { Spark } = await import('../spark.js');
    ci.sparkCta = new Spark(canvas, { intensity: .9 });
    ci.sparkCta.set(1);
    if (!ci.reduced) ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'center center', scrub: true,
      onUpdate: s => ci.sparkCta.set(1 - s.progress * 0.9) });
  } else section.classList.add('no-webgl');
  if (ci.reduced) return;
  const split = new SplitText(section.querySelector('.cta__title'), { type: 'words', wordsClass: 'word' });
  gsap.from(split.words, { opacity: 0, y: 24, stagger: .06, duration: 1.2, scrollTrigger: { trigger: section, start: 'top 60%', once: true } });
}
