# Portfolio

Static portfolio site for Muhammad Zaheeb, built with Astro and TypeScript. A live black hole stays on
screen for the whole home page and bends whatever is behind it.

## Where things live

| Path                       | What it holds                                                        |
| :------------------------- | :------------------------------------------------------------------- |
| `src/data/site.ts`         | All content: projects, prices, terms, research and contact details   |
| `src/data/schema.ts`       | Structured data (JSON-LD)                                            |
| `src/styles/global.css`    | Colour and type tokens (Archivo, self-hosted) and shared styles      |
| `src/components/`          | One component per section of the home page                           |
| `src/scripts/hole.ts`      | The black hole: light-path tables, shaders and the renderer          |
| `src/scripts/sky.ts`       | Home page scene: where the hole is at each scroll position           |
| `src/scripts/home.ts`      | Text editor, survey answers and the message built from a price       |
| `src/scripts/small-hole.ts`| The small hole on case studies and the 404 page                      |
| `src/scripts/enquiry.ts`   | Enquiry form checks and sending                                      |
| `src/pages/work/`          | Case study pages                                                     |
| `src/pages/og/`            | Social preview images, drawn at build time                           |

## How the sky behaves

- The name and the project screenshots are drawn on the canvas so they can be bent. The real heading and
  images stay in the page for screen readers and search.
- Without WebGL2 or JavaScript, the page falls back to ordinary blocks and a still of the hole
  (`src/assets/hole.jpg`). The `gl` class on `<html>` switches between the two.
- With reduced motion, the scene changes only while scrolling. It stops when the tab is hidden, idles at
  half speed, and lowers its resolution if the machine falls behind.
- Add `data-veil` to a block of text that the disk can pass behind. The light is held down under it so the
  text keeps its contrast.
- `src/assets/hero.jpg`, used for the home share card, is a screenshot of the hero's canvas. Retake it if
  the hero changes.

## Commands

| Command           | Action                                      |
| :---------------- | :------------------------------------------ |
| `npm install`     | Install dependencies                        |
| `npm run dev`     | Start the dev server at `localhost:4321`    |
| `npm run build`   | Build the production site to `./dist/`      |
| `npm run preview` | Preview the production build locally        |

## Deploying: set `SITE_URL`

Set the `SITE_URL` environment variable to the production origin when you build, for example:

```sh
SITE_URL=https://example.com npm run build
```

It is used for canonical links, `og:url`, absolute Open Graph image URLs, the sitemap, and the
`Sitemap:` line in `robots.txt`. If it is unset the site still builds, but all of those are left out
and the build prints a warning. Set it in your host's project environment settings so production
builds always have it.
