export async function init(section, ci) {
  const items = gsap.utils.toArray('.publico__item', section);
  if (ci.reduced) { items.forEach(i => i.classList.add('is-revealed')); return; }
  items.forEach(item => ScrollTrigger.create({ trigger: item, start: 'top 70%', onEnter: () => item.classList.add('is-revealed') }));
}
