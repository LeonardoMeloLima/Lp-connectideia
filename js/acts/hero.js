export async function init(section, ci) {
  const title = section.querySelector('.hero__title');
  const lede = section.querySelector('.hero__lede');
  const cta = section.querySelector('.hero__cta');
  const canvas = section.querySelector('#hero-canvas');

  if (ci.webgl) {
    try {
      const { Spark } = await import('../spark.js');
      ci.spark = new Spark(canvas);
      section.addEventListener('pointermove', e => {
        const r = section.getBoundingClientRect();
        ci.spark.setMouse((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
      });
    } catch (err) {
      section.classList.add('no-webgl');
      console.warn('[act hero] Spark falhou, aplicando fallback', err);
    }
  } else {
    section.classList.add('no-webgl');
  }

  if (ci.reduced) return;

  const split = new SplitText(title, { type: 'chars,words', charsClass: 'char' });
  const tl = gsap.timeline({ delay: 0.3 });
  tl.from(split.chars, { yPercent: 110, opacity: 0, rotateX: -40, duration: 1.4, stagger: 0.02 })
    .from(lede, { y: 24, opacity: 0, duration: 1 }, '-=0.8')
    .from(cta.children, { y: 16, opacity: 0, duration: .8, stagger: .1 }, '-=0.6');
  if (ci.spark) tl.fromTo({ p: 0 }, { p: 0 }, { p: .12, duration: 2, onUpdate() { ci.spark.set(this.targets()[0].p); } }, 0);

  // ao rolar, a faísca cresce e vira a luz do ato 01
  ScrollTrigger.create({ trigger: section, start: 'top top', end: 'bottom top', scrub: true,
    onUpdate: s => { ci.spark?.set(0.12 + s.progress * 0.88); gsap.set(title, { yPercent: s.progress * -30, opacity: 1 - s.progress * 1.2 }); } });
}
