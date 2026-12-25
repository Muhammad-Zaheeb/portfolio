import { EMPTY, makeHole, type Hole } from './hole';
import { whileVisible } from './while-visible';

/**
 * The live black hole beside the name. It stays where it is and scrolls away with the page: only its
 * gas turns, unless someone drags it. Phones never load this file; they get a still picture.
 */

const NAME_FONT = '"Archivo Wide", Arial, sans-serif';
const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

export function startSky(canvas: HTMLCanvasElement) {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = find('#top');
  const intro = find('.intro');

  const make = (): Hole | null => {
    try {
      return makeHole(canvas);
    } catch (error) {
      console.error(error);
      return null;
    }
  };
  let hole = make();
  if (!hole) return root.classList.remove('gl');

  let W = 0;
  let H = 0;
  let quality = Math.min(devicePixelRatio || 1, 1.5);
  const home = { x: 0, y: 0, s: 0.086 };
  const pull = { x: 0, y: 0 };
  let veil = [0, 0, 0, 0];

  // Fractions of the canvas to sky units.
  const X = (f: number) => ((f * 2 - 1) * W) / H;
  const Y = (f: number) => 1 - f * 2;

  /** Draws the name on a sheet the size of the canvas, for the shader to bend, and puts the hole beside it. */
  function layout() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!hole || !W || !H) return;
    const k = Math.min(devicePixelRatio || 1, 2);
    const sheet = document.createElement('canvas');
    sheet.width = W * k;
    sheet.height = H * k;
    const ctx = sheet.getContext('2d')!;
    ctx.scale(k, k);
    const pad = Math.max(20, Math.min(W * 0.05, 80));
    const size = Math.min(W * 0.128, H * 0.27);
    const tracking = -size * 0.035;
    ctx.fillStyle = '#fff';
    ctx.font = `560 ${size}px ${NAME_FONT}`;
    // Safari has no letter spacing on canvas, so there the letters are placed one by one.
    const native = 'letterSpacing' in CanvasRenderingContext2D.prototype;
    if (native) ctx.letterSpacing = `${tracking}px`;
    const write = (word: string, x: number, y: number) => {
      if (native) return ctx.fillText(word, x, y);
      for (const letter of word) {
        ctx.fillText(letter, x, y);
        x += ctx.measureText(letter).width + tracking;
      }
    };
    const top = H * 0.17 + size * 0.72;
    const [first, last] = find('h1').innerText.trim().split(/\s+/);
    write(first, pad - size * 0.06, top);
    write(last, pad - size * 0.04, top + size * 0.95);
    hole.setName(sheet);

    const width = ctx.measureText(last).width + (native ? 0 : tracking * last.length);
    home.x = X((pad + width + size * 1.9) / W);
    home.y = Y((top + size * 1.32) / H);
    // The disk reaches about ten radii out, so this keeps it clear of the letters.
    home.s = Math.min(0.086, (size * 0.36) / H);

    // Text beside the page edge shades everything out to that edge, rather than leaving a bright strip.
    const box = intro.getBoundingClientRect();
    const right = box.right;
    const y = box.top - canvas.getBoundingClientRect().top;
    veil = [X((right - W) / 2 / W), Y((y + box.height / 2) / H), (right + W) / H, box.height / H];
    hole.size(Math.round(W * quality), Math.round(H * quality));
  }

  /* ---- drawing: about 30 frames a second, and none while it is off screen ---- */

  let raf = 0;
  let last = 0;
  let clock = 0;
  let visible = false;
  let drag: { x: number; y: number; fromX: number; fromY: number } | null = null;
  let seen = 0;
  let slow = 0;

  const draw = () => {
    // How far the hole has been dragged from its place: the name is straight, and nothing is dimmed, until it moves.
    const away = Math.min(1, Math.hypot(pull.x, pull.y) / 0.35);
    hole?.draw({
      ...EMPTY,
      x: home.x + pull.x,
      y: home.y + pull.y,
      s: home.s,
      star: 1,
      t: clock,
      textA: 1,
      textB: away,
      veils: away > 0.01 ? [{ rect: veil, cap: 0.04 ** away }] : [],
    });
  };

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!drag && now - last < 30) return;
    const dt = Math.min(60, now - last);
    last = now;
    if (!still.matches) clock += dt / 1000;
    if (!drag) {
      // Let go, it drifts home.
      const keep = still.matches ? 0 : Math.exp(-dt / 1100);
      pull.x *= keep;
      pull.y *= keep;
    }
    draw();
    // Drop the resolution a little if this machine can't keep up.
    seen++;
    if (dt > 45) slow++;
    if (seen > 40) {
      if (slow > 18 && quality > 0.7) {
        quality = Math.max(0.7, quality * 0.8);
        hole?.size(Math.round(W * quality), Math.round(H * quality));
      }
      seen = slow = 0;
    }
    if (still.matches && !drag) stop();
  }
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const start = () => {
    if (raf || !visible || !hole) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  /* ---- listeners ---- */

  hero.addEventListener('pointerdown', (e) => {
    if (!hole || e.button || (e.target as Element).closest('.intro')) return;
    drag = { x: e.clientX, y: e.clientY, fromX: pull.x, fromY: pull.y };
    hero.setPointerCapture(e.pointerId);
    hero.classList.add('held');
    root.classList.add('done');
    start();
  });
  hero.addEventListener('pointermove', (e) => {
    if (!drag) return;
    pull.x = drag.fromX + ((e.clientX - drag.x) / H) * 2;
    pull.y = drag.fromY - ((e.clientY - drag.y) / H) * 2;
  });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    hero.addEventListener(type, () => {
      drag = null;
      hero.classList.remove('held');
    });
  }
  still.addEventListener('change', start);

  // If the graphics context is lost, show the still picture until the browser gives it back.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    hole = null;
    stop();
    root.classList.remove('gl');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    hole = make();
    if (!hole) return;
    root.classList.add('gl');
    layout();
    start();
  });

  // The name can only be drawn once its font is here. Don't wait for ever, but correct it when it lands.
  const font = document.fonts.load(`560 100px ${NAME_FONT}`, find('h1').innerText).catch(() => {});
  const begin = () => {
    layout();
    draw();
  };
  Promise.race([font, new Promise((done) => setTimeout(done, 2500))]).then(() => {
    new ResizeObserver(begin).observe(canvas);
    whileVisible(canvas, () => { visible = true; start(); }, () => { visible = false; stop(); });
  });
  font.then(begin);
}
