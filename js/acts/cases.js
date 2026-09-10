import { CASES } from '../data/cases.js';

const VERT = `attribute vec2 position; attribute vec2 uv; varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,0.,1.); }`;
const FRAG = `precision highp float; varying vec2 vUv; uniform sampler2D uTex; uniform float uHover, uTime; uniform vec2 uMouse;
void main(){ vec2 uv = vUv; float d = distance(uv, uMouse);
  float wave = sin((uv.y + uTime*.6) * 14.) * .008 + sin((uv.x - uTime*.4) * 11.) * .008;
  uv += wave * uHover * smoothstep(.6, 0., d);
  gl_FragColor = texture2D(uTex, uv); }`;

export async function init(section, ci) {
  const track = section.querySelector('#cases-track');
  track.innerHTML = CASES.map(c => `
    <a class="case" ${c.link ? `href="${c.link}" target="_blank" rel="noopener"` : 'role="group"'} data-slug="${c.slug}">
      <div class="case__media"><img src="${c.image}" alt="${c.title}" loading="lazy" width="1600" height="1000"><canvas></canvas></div>
      <div class="case__meta"><h3>${c.title}</h3><span class="label">${c.tag}</span><span class="case__arrow">${c.link ? '↗' : '—'}</span></div>
    </a>`).join('');

  // refresh após imagens
  const imgs = [...track.querySelectorAll('img')];
  Promise.all(imgs.map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => ScrollTrigger.refresh());

  ci.mm.add('(min-width: 900px)', () => {
    if (ci.reduced) {
      // finding 2 (final review): the horizontal scrub is what keeps the
      // 5480px track reachable inside a 1440px pinned section. Skipping it
      // without also unstacking left 5 of 6 cases permanently off-screen, so
      // fall back to the same vertical list mobile uses.
      track.classList.add('is-static');
      return () => track.classList.remove('is-static');
    }
    const dist = () => track.scrollWidth - innerWidth + parseFloat(getComputedStyle(section).paddingLeft) * 2;
    // finding 3 (final review): no manual `tween.scrollTrigger.kill()` here —
    // gsap.matchMedia() already reverts everything created inside this
    // context (including the pinned ScrollTrigger) when the media query no
    // longer matches. Manually killing it corrupts that bookkeeping and the
    // pin never comes back on a later desktop -> mobile -> desktop resize.
    gsap.to(track, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: true, invalidateOnRefresh: true, refreshPriority: 1 } });
  });

  if (ci.webgl && ci.desktop) {
    const { Renderer, Program, Mesh, Triangle, Texture } = await import('https://cdn.jsdelivr.net/npm/ogl@1.0.11/+esm');
    track.querySelectorAll('.case').forEach(card => {
      const canvas = card.querySelector('canvas'); const img = card.querySelector('img');
      let r, prog, mesh, raf, hover = 0, target = 0;
      const build = () => {
        r = new Renderer({ canvas, dpr: 1, alpha: true }); const gl = r.gl;
        const tex = new Texture(gl, { image: img, generateMipmaps: false, flipY: true });
        prog = new Program(gl, { vertex: VERT, fragment: FRAG, uniforms: { uTex: { value: tex }, uHover: { value: 0 }, uTime: { value: 0 }, uMouse: { value: [.5, .5] } } });
        mesh = new Mesh(gl, { geometry: new Triangle(gl), program: prog });
        r.setSize(canvas.clientWidth, canvas.clientHeight);
        // A lost context (GPU reset, too many concurrent contexts across the
        // 6 per-card canvases + the hero/CTA ones) would otherwise leave this
        // canvas painting black forever, permanently covering the case image
        // it's supposed to only ripple on hover. Hide it so the plain <img>
        // (always underneath, object-fit: cover) shows instead.
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); canvas.style.display = 'none'; }, { once: true });
      };
      const loop = t => { hover += (target - hover) * .08; prog.uniforms.uHover.value = hover; prog.uniforms.uTime.value = t / 1000; r.render({ scene: mesh });
        if (hover > .01 || target) raf = requestAnimationFrame(loop); };
      card.addEventListener('pointerenter', () => { if (!r) { if (!img.complete) return; build(); } target = 1; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); });
      card.addEventListener('pointerleave', () => { target = 0; });
      card.addEventListener('pointermove', e => { if (!prog) return; const b = canvas.getBoundingClientRect(); prog.uniforms.uMouse.value = [(e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height]; });
    });
  }
}
