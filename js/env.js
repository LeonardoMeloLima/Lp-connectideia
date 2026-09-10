export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isDesktop = () => matchMedia('(min-width: 900px)').matches;
export const canWebGL = () => {
  if (reducedMotion()) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
};
