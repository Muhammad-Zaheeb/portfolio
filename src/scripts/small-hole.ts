import { whileVisible } from './while-visible';

/** A small, calm black hole for the inner pages. It only runs while it can be seen. Phones show a still picture. */
const canvas = document.querySelector<HTMLCanvasElement>('[data-hole]');
const root = document.documentElement;

async function start(canvas: HTMLCanvasElement) {
  const { EMPTY, makeHole } = await import('./hole');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const make = () => {
    try {
      return makeHole(canvas);
    } catch (error) {
      console.error(error);
      return null;
    }
  };
  let hole = make();
  if (!hole) root.classList.remove('gl');

  let raf = 0;
  let last = 0;
  let clock = 0;
  const draw = () => {
    const scale = Math.min(devicePixelRatio || 1, 1.25);
    hole?.size(Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale));
    hole?.draw({ ...EMPTY, s: 0.125, el: 0.15, ro: -0.2, t: clock });
  };
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (now - last < 30) return;
    clock += Math.min(60, now - last) / 1000;
    last = now;
    draw();
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  let visible = false;
  const run = () => {
    if (visible && !raf && !still.matches) raf = requestAnimationFrame(frame);
  };

  whileVisible(canvas, () => { visible = true; run(); }, () => { visible = false; stop(); });
  still.addEventListener('change', () => (still.matches ? stop() : run()));
  new ResizeObserver(draw).observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    hole = null;
    root.classList.remove('gl');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    hole = make();
    root.classList.toggle('gl', !!hole);
    draw();
  });
}

if (canvas && root.classList.contains('gl')) start(canvas).catch(() => root.classList.remove('gl'));
