import type { APIRoute, GetStaticPaths } from 'astro';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { site, projects } from '../../data/site';

// Open Graph cards are rendered at build time: no runtime cost, nothing shipped to the browser.
// JPEG keeps them small enough for chat apps to show a preview.

const WIDTH = 1200;
const HEIGHT = 630;

// Builds run from the project root. The card renderer needs plain fonts, so these are fixed cuts of Archivo.
const assets = Promise.all([
  readFile(path.resolve('src/assets/fonts/archivo-wide-560.ttf')),
  readFile(path.resolve('src/assets/fonts/archivo-400.ttf')),
  readFile(path.resolve('src/assets/hole.jpg')),
  // The home page's own first screen: the name with the hole bending it.
  readFile(path.resolve('src/assets/hero.jpg')),
]);

// The same tokens as src/styles/global.css.
const colour = { star: '#f1f4fa', dim: '#a9b2c3', ember: '#ff8a4c' };

interface Card {
  title: string;
  line: string;
  note: string;
}

const cards: Record<string, Card> = {
  home: {
    title: site.name,
    line: 'Web apps, and websites for businesses.',
    note: `${site.degree}, ${site.university}`,
  },
  ...Object.fromEntries(
    projects.map((p) => [
      p.slug,
      {
        title: p.title,
        line: p.summary,
        note: p.notice ?? (p.role ? `${p.role} by ${site.name}` : `A project by ${site.name}`),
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

export const GET: APIRoute = async ({ params }) => {
  const slug = params.slug as string;
  const card = cards[slug];
  const [wide, regular, hole, hero] = await assets;
  const home = slug === 'home';
  // The home card is the hero itself. On the others the hole stays in the corner.
  const picture = home
    ? { data: hero, left: 0, top: 0, width: WIDTH, height: HEIGHT }
    : { data: hole, left: 640, top: -170, width: 760, height: 456 };

  const tree = h('div', { width: WIDTH, height: HEIGHT, display: 'flex', position: 'relative', background: '#000', color: colour.star, fontFamily: 'Archivo' }, [
    h('img', { position: 'absolute', left: picture.left, top: picture.top, width: picture.width, height: picture.height }, undefined, {
      src: `data:image/jpeg;base64,${picture.data.toString('base64')}`,
      width: picture.width,
      height: picture.height,
    }),
    h('div', { position: 'absolute', left: 64, bottom: 56, width: 1040, display: 'flex', flexDirection: 'column' }, [
      ...(home ? [] : [h('div', { display: 'flex', fontFamily: 'Archivo Wide', fontSize: 112, lineHeight: 0.96, letterSpacing: -4 }, card.title)]),
      h('div', { display: 'flex', marginTop: 34, fontSize: 32, lineHeight: 1.35 }, card.line),
      h('div', { display: 'flex', marginTop: 14, fontSize: 25, color: card.note.startsWith('Concept') ? colour.ember : colour.dim }, card.note),
    ]),
  ]);

  const svg = await satori(tree as never, {
    width: WIDTH,
    height: HEIGHT,
    fonts: [
      { name: 'Archivo Wide', data: wide, weight: 400, style: 'normal' },
      { name: 'Archivo', data: regular, weight: 400, style: 'normal' },
    ],
  });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng();
  const jpg = await sharp(png).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
};
