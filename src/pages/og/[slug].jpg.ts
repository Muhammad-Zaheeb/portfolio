import type { APIRoute, GetStaticPaths } from 'astro';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { site, projects } from '../../data/site';

// Open Graph cards are rendered at build time: no runtime cost, nothing shipped to the browser.
// JPEG keeps them small enough for chat apps to show a preview.

const require = createRequire(import.meta.url);
const font = (pkg: string, file: string) => readFile(require.resolve(`${pkg}/files/${file}`));

const assets = Promise.all([
  font('@fontsource/bodoni-moda', 'bodoni-moda-latin-400-normal.woff'),
  font('@fontsource/bodoni-moda', 'bodoni-moda-latin-400-italic.woff'),
  font('@fontsource/ibm-plex-sans', 'ibm-plex-sans-latin-300-normal.woff'),
  font('@fontsource/ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff'),
  // The render behind the home and Event Horizon cards. Builds run from the project root.
  sharp(path.resolve('src/assets/event-horizon.jpg')).resize(1200, 675).jpeg({ quality: 88 }).toBuffer(),
]);

// The same tokens as src/styles/global.css.
const colour = { void: '#000000', deep: '#0d0a07', bone: '#efe7da', bone2: '#d9d0c2', rule: '#2e2820', disk: '#d9a566' };

interface Card {
  title: string;
  line: string;
  note: string;
  render: boolean;
}

const cards: Record<string, Card> = {
  home: { title: site.name, line: site.tagline, note: `${site.degree}, ${site.university}`, render: true },
  ...Object.fromEntries(
    projects.map((p) => [
      p.slug,
      {
        title: p.title,
        line: p.summary,
        note: p.notice ?? (p.role ? `${p.role} by ${site.name}` : `A project by ${site.name}`),
        render: p.slug === 'event-horizon',
      },
    ]),
  ),
};

export const getStaticPaths = (() => Object.keys(cards).map((slug) => ({ params: { slug } }))) satisfies GetStaticPaths;

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
  type,
  props: { style, children, ...extra },
});

/** The home card mirrors the hero: the name in two centred lines over the render. */
const homeCopy = (card: Card): Node => {
  const [given, family] = card.title.split(' ');
  return h('div', { position: 'absolute', left: 0, bottom: 44, width: 1200, display: 'flex', flexDirection: 'column', alignItems: 'center' }, [
    h('div', { display: 'flex', fontFamily: 'Bodoni', fontStyle: 'italic', fontSize: 100, lineHeight: 1, letterSpacing: -1 }, given),
    h('div', { display: 'flex', marginTop: -6, fontFamily: 'Bodoni', fontSize: 162, lineHeight: 0.95, letterSpacing: -4 }, family),
    h('div', { display: 'flex', marginTop: 24, fontFamily: 'Bodoni', fontStyle: 'italic', fontSize: 36 }, card.line),
    h('div', { display: 'flex', marginTop: 14, fontSize: 22, color: colour.disk }, card.note),
  ]);
};

const studyCopy = (card: Card): Node =>
  h('div', { position: 'absolute', left: 72, bottom: 56, width: 1056, display: 'flex', flexDirection: 'column' }, [
    h('div', { display: 'flex', fontFamily: 'Bodoni', fontSize: 124, lineHeight: 0.95, letterSpacing: -3 }, card.title),
    h(
      'div',
      {
        display: 'flex',
        marginTop: 28,
        paddingTop: 24,
        borderTop: `1px solid ${colour.disk}`,
        fontWeight: 300,
        fontSize: 32,
        lineHeight: 1.4,
        color: colour.bone2,
      },
      card.line,
    ),
    h('div', { display: 'flex', marginTop: 20, fontSize: 23, color: colour.disk }, card.note),
  ]);

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug as string;
  const card = cards[slug];
  const [display, italic, light, sans, render] = await assets;
  const home = slug === 'home';

  const layers: Node[] = [];
  if (card.render) {
    layers.push(
      h('img', { position: 'absolute', left: 0, top: home ? -40 : -110, width: 1200, height: 675 }, undefined, {
        src: `data:image/jpeg;base64,${render.toString('base64')}`,
        width: 1200,
        height: 675,
      }),
      h('div', {
        position: 'absolute',
        left: 0,
        top: 0,
        width: 1200,
        height: 630,
        backgroundImage: home
          ? 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.12) 28%, rgba(0,0,0,0.62) 62%, rgba(0,0,0,0.97) 100%)'
          : 'linear-gradient(180deg, rgba(13,10,7,0) 24%, rgba(13,10,7,0.82) 52%, rgba(13,10,7,1) 84%)',
      }),
    );
  } else {
    // A thin photon ring leaving the corner, in place of the render.
    layers.push(
      h('div', { position: 'absolute', left: 820, top: -300, width: 640, height: 640, borderRadius: 320, background: colour.void, border: `1.5px solid ${colour.disk}` }),
      h('div', { position: 'absolute', left: 770, top: -350, width: 740, height: 740, borderRadius: 370, border: `1px solid ${colour.rule}` }),
    );
  }

  layers.push(home ? homeCopy(card) : studyCopy(card));

  const tree = h(
    'div',
    { width: 1200, height: 630, display: 'flex', position: 'relative', background: home ? colour.void : colour.deep, color: colour.bone, fontFamily: 'Plex' },
    layers,
  );

  const svg = await satori(tree as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: 'Bodoni', data: display, weight: 400, style: 'normal' },
      { name: 'Bodoni', data: italic, weight: 400, style: 'italic' },
      { name: 'Plex', data: light, weight: 300, style: 'normal' },
      { name: 'Plex', data: sans, weight: 400, style: 'normal' },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  const jpg = await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
};
