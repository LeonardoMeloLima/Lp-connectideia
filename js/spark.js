// jsDelivr's raw `src/index.js` re-exports ~70 individual unbundled files (ogl
// ships no dist build; package.json's "main"/"exports" both point at src/index.js
// directly), so importing it triggers a serial waterfall of ~70 HTTP requests
// that can take 900ms-1.7s+ to resolve before Spark can construct at all. The
// `+esm` endpoint asks jsDelivr to bundle the package server-side into one file
// (~150-300ms, confirmed to export the same Renderer/Program/Mesh/Triangle).
import { Renderer, Program, Mesh, Triangle } from 'https://cdn.jsdelivr.net/npm/ogl@1.0.11/+esm';

const VERT = `
attribute vec2 position; attribute vec2 uv; varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position, 0., 1.); }`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uTime, uProgress, uIntensity, uAspect;
uniform vec2 uMouse;
uniform vec3 uSpark;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
void main(){
  vec2 uv = (vUv - .5) * vec2(uAspect, 1.);
  vec2 m = uMouse * .12;
  float d = length(uv - m);
  float r = mix(.02, 1.6, uProgress);
  float core = smoothstep(r, 0., d);
  float halo = exp(-d * mix(9., 1.2, uProgress)) * .6;
  // poeira em luz de projetor
  float dust = 0.;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 g = uv * (14. + fi * 9.) + vec2(uTime * (.02 + fi * .01), uTime * .015);
    vec2 cell = floor(g); vec2 fr = fract(g);
    vec2 p = vec2(hash(cell), hash(cell + 7.3));
    float sz = .03 + hash(cell + 3.1) * .05;
    float twinkle = .5 + .5 * sin(uTime * (1. + hash(cell) * 3.) + hash(cell) * 6.28);
    dust += smoothstep(sz, 0., length(fr - p)) * twinkle * exp(-d * 1.8);
  }
  float fog = noise(uv * 2.5 + uTime * .03) * .12 * (1. - uProgress);
  float l = (core + halo + dust * .5 + fog) * uIntensity;
  vec3 col = uSpark * l;
  gl_FragColor = vec4(col, 1.);
}`;

// preserveDrawingBuffer:true costs an extra backbuffer copy per frame (the
// GPU can no longer implicitly clear-and-discard) and is only needed so a
// readPixels() called from outside the render loop (the QA pixel-visibility
// check in hero.mjs/cta.mjs) can see the real drawn frame instead of an
// undefined/cleared one. Gate it behind ?qa=1 so production visitors get the
// cheaper default and only the QA harness (which navigates with that param)
// pays the cost.
const QA_MODE = new URLSearchParams(location.search).get('qa') === '1';

export class Spark {
  constructor(canvas, { intensity = 1 } = {}) {
    this.renderer = new Renderer({ canvas, alpha: false, dpr: Math.min(devicePixelRatio, 1.5), antialias: false, preserveDrawingBuffer: QA_MODE });
    const gl = this.renderer.gl;
    this.program = new Program(gl, { vertex: VERT, fragment: FRAG, uniforms: {
      uTime: { value: 0 }, uProgress: { value: 0 }, uIntensity: { value: intensity }, uAspect: { value: 1 },
      uMouse: { value: [0, 0] }, uSpark: { value: [0.949, 0.710, 0.267] } } });
    this.mesh = new Mesh(gl, { geometry: new Triangle(gl), program: this.program });
    this.mouse = [0, 0]; this.target = [0, 0];
    this.loop = this.loop.bind(this);
    // Throttle to one resize per animation frame: a drag-resize or an
    // orientation change on mobile can fire many 'resize' events in quick
    // succession, and each one otherwise re-measures the parent box and
    // writes to a uniform synchronously — wasted work between frames that
    // never get painted.
    let resizeQueued = false;
    this.resize = this.resize.bind(this);
    this.onResize = () => {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(() => { resizeQueued = false; this.resize(); });
    };
    addEventListener('resize', this.onResize); this.resize();
    this.visible = true;
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }); this.io.observe(canvas);
    // A lost WebGL context (GPU reset, too many contexts, driver crash) stops
    // rendering but leaves the <canvas> element in the DOM — without this it
    // paints as a permanently black/blank box over the hero/CTA background.
    // preventDefault() opts into the (rare) 'webglcontextrestored' event, but
    // OGL doesn't support re-creating GL resources on restore, so the safest
    // fix is the same one used for a WebGL-unsupported browser: stop the loop
    // and fall back to the CSS `.hero__fallback` glow via the `no-webgl` class.
    this.onContextLost = e => { e.preventDefault(); cancelAnimationFrame(this.raf); canvas.closest('.act')?.classList.add('no-webgl'); };
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    this.raf = requestAnimationFrame(this.loop);
  }
  resize() {
    const c = this.renderer.gl.canvas;
    // OGL's setSize() writes an inline canvas.style.width/height, which would
    // outrank the CSS `.hero__canvas { width:100%; height:100% }` rule and make
    // c.clientWidth/clientHeight forever report back its own last inline value
    // (stuck at the 300x150 default). Measure the parent box instead, which is
    // sized by CSS alone (`.hero__bg { position:absolute; inset:0 }`).
    const parent = c.parentElement;
    const w = parent ? parent.clientWidth : c.clientWidth;
    const h = parent ? parent.clientHeight : c.clientHeight;
    this.renderer.setSize(w, h);
    this.program.uniforms.uAspect.value = w / Math.max(1, h);
  }
  set(p) { this.program.uniforms.uProgress.value = gsap.utils.clamp(0, 1, p); }
  setMouse(x, y) { this.target = [x, y]; }
  loop(t) {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.visible) return;
    this.mouse[0] += (this.target[0] - this.mouse[0]) * 0.05;
    this.mouse[1] += (this.target[1] - this.mouse[1]) * 0.05;
    this.program.uniforms.uMouse.value = this.mouse;
    this.program.uniforms.uTime.value = t / 1000;
    this.renderer.render({ scene: this.mesh });
  }
  destroy() {
    cancelAnimationFrame(this.raf); removeEventListener('resize', this.onResize); this.io.disconnect();
    this.renderer.gl.canvas.removeEventListener('webglcontextlost', this.onContextLost);
  }
}
