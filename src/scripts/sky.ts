import { EMPTY, makeHole, type Hole, type Picture, type Scene, type Veil } from './hole';

/**
 * The sky behind the home page. One black hole is on screen the whole way down: it bends the name,
 * wipes from one project screenshot to the next, holds the survey points, rings the portrait, sits
 * above the prices, and is fallen into at the contact section. Its pose is a function of the scroll
 * position, set by keyframes measured from the real layout.
 */

/** The numbers that are blended between keyframes. */
interface Pose {
  x: number;
  y: number;
  s: number;
  el: number;
  ro: number;
  star: number;
  rout: number;
  orbit: number;
  lens: number;
}
/** `at` is a scroll position. `linear` keyframes are arrived at in step with the scroll. */
type Key = Pose & { at: number; linear?: boolean };

interface Shot {
  img: HTMLImageElement;
  tex: WebGLTexture | null;
  rect: number[];
}

const REST: Omit<Pose, 'x' | 'y' | 's'> = { el: 0.17, ro: -0.22, lens: 10, star: 0.5, rout: 11, orbit: 0 };
const INTRO_MS = 4200;
const SMALL = 820;
const NAME_FONT = '"Archivo Wide", Arial, sans-serif';

const find = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const pageTop = (el: Element) => el.getBoundingClientRect().top + scrollY;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Starts the sky, or returns null if this browser cannot draw it. */
export function startSky(canvas: HTMLCanvasElement) {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = find('#top');
  const shots = [...document.querySelectorAll<HTMLElement>('.shot')];
  const pictures: Shot[] = [...document.querySelectorAll<HTMLImageElement>('.pin > img:not(.still)')].map((img) => ({
    img,
    tex: null,
    rect: [0, 0, 1, 1],
  }));
  // Blocks of text that need a dark ground, with how bright the light behind them may get.
  const veiled = [...document.querySelectorAll<HTMLElement>('[data-veil]')].map((el) => ({
    el,
    cap: Number(el.dataset.veil) || 0.04,
  }));

  let hole: Hole | null = null;
  try {
    hole = makeHole(canvas);
  } catch (error) {
    console.error(error);
  }
  if (!hole) return null;

  /* ---- layout ---- */

  let W = 0;
  let H = 0;
  let vh = 0;
  let aspect = 1;
  let small = false;
  let quality = Math.min(devicePixelRatio || 1, 1.5);
  let name = { size: 0, top: 0, left: 0, width: 0 };
  let keys: Key[] = [];
  let cuts: { at: number; shot: Shot | null }[] = [];

  // Fractions of the screen to sky units.
  const X = (f: number) => (f * 2 - 1) * aspect;
  const Y = (f: number) => 1 - f * 2;

  /** Draws the name on a sheet the size of the screen, for the shader to bend. */
  function drawName() {
    const k = Math.min(devicePixelRatio || 1, 2);
    const sheet = document.createElement('canvas');
    sheet.width = W * k;
    sheet.height = H * k;
    const ctx = sheet.getContext('2d')!;
    ctx.scale(k, k);
    const pad = Math.max(20, Math.min(W * 0.05, 80));
    const size = small ? W * 0.134 : Math.min(W * 0.128, H * 0.27);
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
    const top = small ? H * 0.25 : H * 0.17 + size * 0.72;
    const [first, last] = find('h1').innerText.trim().split(/\s+/);
    write(first, pad - size * 0.06, top);
    write(last, pad - size * 0.04, top + size * 0.95);
    hole!.setName(sheet);
    name = { size, top, left: pad, width: ctx.measureText(last).width + (native ? 0 : tracking * last.length) };
  }

  function placePictures() {
    for (const p of pictures) {
      const ratio = p.img.naturalHeight / p.img.naturalWidth || 0.625;
      if (small) {
        const half = aspect * 0.9;
        p.rect = [0, Y(0.27), half, half * ratio];
        continue;
      }
      const left = X(0.41);
      const right = X(1) - 0.13;
      let halfWidth = (right - left) / 2;
      let halfHeight = halfWidth * ratio;
      if (halfHeight > 0.74) {
        halfHeight = 0.74;
        halfWidth = halfHeight / ratio;
      }
      p.rect = [right - halfWidth, 0, halfWidth, halfHeight];
    }
  }

  function setKeys() {
    const list: (Partial<Key> & Pick<Key, 'at' | 'x' | 'y' | 's'>)[] = [];

    // Beside the name, then up close for Event Horizon.
    const event = pageTop(shots[0]);
    const close = { x: small ? 0 : X(0.745), y: small ? 0.42 : 0.02, s: small ? 0.072 : 0.112, star: 0.7 };
    list.push(
      {
        at: 0,
        x: small ? X(0.74) : X((name.left + name.width + name.size * 1.75) / W),
        y: Y((name.top + name.size * (small ? 3.1 : 1.02)) / H),
        s: small ? 0.056 : 0.086,
        star: 1,
        lens: small ? 7 : 10,
      },
      { ...close, at: event, el: 0.2 },
      { ...close, at: event + vh * 0.3, el: 0.13 },
    );

    // It falls through each screenshot and leaves the next one behind it.
    const [centre, , halfWidth] = pictures[0].rect;
    const edge = small ? aspect * 0.72 : centre + halfWidth - 0.05;
    const s = small ? 0.036 : 0.052;
    cuts = [...shots.slice(1), find('#editor')].map((el, i) => {
      const at = pageTop(el);
      list.push(
        { at: at - vh, x: edge, y: -1.12, s, el: 0.24, ro: -0.5 },
        { at: at - vh / 2, x: small ? 0 : centre, y: 0, s: s * 1.35, el: 0.2, ro: -0.2, linear: true },
        { at, x: edge, y: 1.12, s, el: 0.24, ro: 0.25, linear: true },
      );
      return { at, shot: pictures[i] ?? null };
    });

    // The survey: every student in orbit.
    const research = pageTop(find('#research'));
    const survey = { x: small ? 0 : X(0.745), y: small ? 0.52 : 0, s: small ? 0.031 : 0.0485, ro: -0.3, orbit: 1, rout: 8 };
    list.push(
      { ...survey, at: research - vh * 0.25, orbit: 0, el: 0.3 },
      { ...survey, at: research, el: 0.62 },
      { ...survey, at: research + vh * 0.7, el: 0.75 },
    );

    // The ring sits behind his head and moves with the photo.
    const photo = find('#about figure').getBoundingClientRect();
    const photoTop = photo.top + scrollY;
    const ring = { x: X((photo.left + photo.width * 0.53) / W), s: ((photo.width * 0.092) / H) * 2, el: 0.1, ro: -0.16, rout: 9 };
    for (const [at, linear] of [[photoTop - vh * 0.32, false], [photoTop + photo.width * 0.5, true]] as const) {
      list.push({ ...ring, at, y: Y((photoTop + photo.width * 0.27 - at) / H), linear });
    }

    // Edge-on above the prices, then out of the way.
    const prices = pageTop(find('#prices'));
    list.push(
      { at: prices - vh * 0.1, x: 0, y: small ? 0.5 : 0.46, s: small ? 0.055 : 0.115, el: 0.045, ro: 0, rout: 14 },
      { at: prices + vh * 0.45, x: 0, y: 1.9, s: small ? 0.055 : 0.13, el: 0.045, ro: 0, rout: 14 },
    );

    // And in.
    const fall = pageTop(find('.fall'));
    list.push(
      { at: fall - vh * 0.5, x: 0, y: 1.9, s: 0.1, el: 0.2, ro: 0.1 },
      { at: fall + vh * 0.05, x: 0, y: 0, s: 0.12, el: 0.16, ro: 0.12 },
      { at: fall + vh * 0.95, x: 0, y: small ? -0.2 : -0.08, s: 1.5, el: 0.12, ro: 0.12, star: 0.3 },
    );
    keys = list.map((k) => ({ ...REST, ...k })).sort((a, b) => a.at - b.at);
  }

  const applySize = () => hole?.size(Math.round(W * quality), Math.round(H * quality));

  /** The page moved but the screen is the same: only the keyframes change. */
  function measure() {
    vh = innerHeight;
    placePictures();
    setKeys();
  }
  function layout() {
    if (!hole) return;
    W = innerWidth;
    H = canvas.clientHeight || innerHeight;
    aspect = W / H;
    small = W <= SMALL;
    drawName();
    measure();
    applySize();
  }

  /* ---- one frame ---- */

  let introStart = 0;
  let drag: { x: number; y: number; fromX: number; fromY: number } | null = null;
  const pull = { x: 0, y: 0 };
  let clock = 0;
  let lit = 0;
  let litNow = 0;

  function poseAt(y: number): Pose {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1].at <= y) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const t = clamp01((y - a.at) / Math.max(1, b.at - a.at));
    const e = b.linear ? t : ease(t);
    const mix = (k: keyof Pose) => a[k] + (b[k] - a[k]) * e;
    return {
      x: mix('x'), y: mix('y'), el: mix('el'), ro: mix('ro'), star: mix('star'), rout: mix('rout'), orbit: mix('orbit'), lens: mix('lens'),
      // Size grows by ratio, so a long approach feels even.
      s: a.s * (b.s / a.s) ** e,
    };
  }

  function veils(): Veil[] {
    const list: Veil[] = [];
    for (const { el, cap } of veiled) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -H * 0.1 || r.top > H * 1.1) continue;
      // Text beside a page edge shades everything out to that edge, rather than leaving a bright strip.
      const left = r.left < 120 ? -W : r.left;
      const right = r.right > W - 60 ? W * 2 : r.right;
      list.push({ rect: [X((left + right) / 2 / W), Y((r.top + r.height / 2) / H), ((right - left) / W) * aspect, r.height / H], cap });
    }
    return list;
  }

  function sceneAt(y: number, now: number): Scene {
    const pose = poseAt(y);
    const heroLeft = Math.max(0, 1 - y / vh);
    if (!still.matches) {
      // Arriving, it crosses the name once and settles. After that it drifts a little.
      const p = Math.min(1, (now - introStart) / INTRO_MS);
      if (p < 1 && heroLeft > 0) {
        pose.x += (-aspect - 0.9 - pose.x) * (1 - easeOut(ease(p))) * heroLeft;
        pose.y += 0.16 * Math.sin(p * Math.PI) * heroLeft;
      }
      pose.x += Math.sin(now / 5200) * 0.022 * heroLeft;
      pose.y += Math.cos(now / 6900) * 0.016 * heroLeft;
    }
    pose.x += pull.x * heroLeft;
    pose.y += pull.y * heroLeft;

    let above: Shot | null = null;
    let below: Shot | null = null;
    let wipe = -2;
    cuts.forEach((cut, i) => {
      const k = (y - cut.at + vh) / vh;
      if (k >= 1) {
        above = cut.shot;
        below = null;
        wipe = -2;
      } else if (k > 0) {
        above = i ? cuts[i - 1].shot : null;
        below = cut.shot;
        wipe = -1 + 2 * k;
      }
    });
    const ready = (shot: Shot | null): Picture | null => (shot?.tex ? { tex: shot.tex, rect: shot.rect } : null);

    return {
      ...EMPTY,
      ...pose,
      t: clock,
      textY: (y / H) * 2,
      textA: y < vh * 1.05 ? 1 : 0,
      a: ready(above),
      b: ready(below),
      wipe,
      pick: litNow,
      px: quality * (small ? 0.75 : 1),
      veils: veils(),
    };
  }

  /** True when the disk is off screen, so a resting page has nothing left to animate. */
  function outOfSight(y: number) {
    const pose = poseAt(y);
    if (y < vh || pose.orbit > 0) return false;
    const reach = pose.s * (5 + pose.rout * (Math.sin(pose.el) + Math.abs(Math.sin(pose.ro))));
    return Math.abs(pose.y) - reach > 1;
  }

  let raf = 0;
  let last = 0;
  let lastY = -1;
  let dirty = 0;
  let seen = 0;
  let slow = 0;
  let resting = false;

  function frame(now: number) {
    raf = 0;
    if (document.hidden || !hole || !keys.length) return;
    const y = scrollY;
    const moving = y !== lastY || drag !== null || now - introStart < INTRO_MS + 200;
    const busy = moving || Math.abs(lit - litNow) > 0.5 || dirty > 0;
    if (!busy) {
      // Nothing moves on its own with reduced motion, or once the hole has left the screen.
      if (still.matches || outOfSight(y)) {
        resting = true;
        return;
      }
      // Half speed when it is only the gas turning.
      if (now - last < 30) {
        raf = requestAnimationFrame(frame);
        return;
      }
    }
    const dt = Math.min(60, now - last);
    last = now;
    if (!still.matches) {
      clock += dt / 1000;
      if (!drag) {
        // Let go, it drifts home.
        const keep = Math.exp(-dt / 1100);
        pull.x *= keep;
        pull.y *= keep;
      }
    }
    litNow += (lit - litNow) * (still.matches ? 1 : 0.12);
    lastY = y;
    dirty--;
    hole.draw(sceneAt(y, now));

    // Drop the resolution a little if this machine can't keep up.
    if (busy && dt < 60) {
      seen++;
      if (dt > 24) slow++;
      if (seen > 40) {
        if (slow > 18 && quality > 0.7) {
          quality = Math.max(0.7, quality * 0.8);
          applySize();
        }
        seen = slow = 0;
      }
    }
    raf = requestAnimationFrame(frame);
  }
  function wake() {
    dirty = 3;
    if (resting) last = performance.now();
    resting = false;
    if (!raf) raf = requestAnimationFrame(frame);
  }

  /* ---- listeners ---- */

  hero.addEventListener('pointerdown', (e) => {
    if (e.button || (e.target as Element).closest('.intro')) return;
    drag = { x: e.clientX, y: e.clientY, fromX: pull.x, fromY: pull.y };
    hero.setPointerCapture(e.pointerId);
    hero.classList.add('held');
    root.classList.add('done');
    wake();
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
  addEventListener('scroll', () => raf || wake(), { passive: true });
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
    wake();
  });
  still.addEventListener('change', wake);

  let resizeTimer: ReturnType<typeof setTimeout>;
  addEventListener('resize', () => {
    // Phones resize when the address bar slides away. The sky already covers the taller size.
    if (small && innerWidth === W) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      layout();
      wake();
    }, 120);
  });
  // Opening the enquiry form, or a late font, moves the sections without resizing the window.
  new ResizeObserver(() => {
    if (!keys.length || !hole) return;
    measure();
    wake();
  }).observe(document.body);

  const loadPicture = (p: Shot) => {
    if (!hole || !p.img.naturalWidth) return;
    p.tex = hole.upload(p.img, p.tex);
    if (W) placePictures();
    wake();
  };
  for (const p of pictures) {
    p.img.addEventListener('load', () => loadPicture(p));
    if (p.img.complete) loadPicture(p);
  }

  // If the graphics context is lost, show the still page until the browser gives it back.
  let lostTimer: ReturnType<typeof setTimeout>;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    hole = null;
    lostTimer = setTimeout(() => root.classList.remove('gl'), 1000);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(lostTimer);
    try {
      hole = makeHole(canvas);
    } catch (error) {
      console.error(error);
    }
    if (!hole) return root.classList.remove('gl');
    root.classList.add('gl');
    for (const p of pictures) {
      p.tex = null;
      loadPicture(p);
    }
    layout();
    wake();
  });

  // The name can only be drawn once its font is here. Don't wait for ever, but correct it when it lands.
  const font = document.fonts.load(`560 100px ${NAME_FONT}`, find('h1').innerText);
  const begin = () => {
    layout();
    introStart = last = performance.now();
    // No entrance for a page opened part-way down, or for anyone who asked for less motion.
    if (still.matches || scrollY > innerHeight * 0.5) introStart -= INTRO_MS * 2;
    wake();
  };
  let begun = false;
  const beginOnce = () => {
    if (begun) return;
    begun = true;
    begin();
  };
  const patience = setTimeout(beginOnce, 2500);
  font.then(
    () => {
      clearTimeout(patience);
      if (!begun) return beginOnce();
      layout();
      wake();
    },
    beginOnce,
  );

  return {
    /** Lights this many of the orbiting points. */
    light(count: number) {
      lit = count;
      wake();
    },
  };
}
