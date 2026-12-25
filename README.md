# Portfolio

Static portfolio site for Muhammad Zaheeb, built with Astro and TypeScript. On a
computer, a live black hole sits beside the name and can be dragged through it. Phones get a still picture, so
the page stays fast.

## Where things live

| Path                       | What it holds                                                        |
| :------------------------- | :------------------------------------------------------------------- |
| `src/data/site.ts`         | All content: projects, prices, terms, research and contact details   |
| `src/data/schema.ts`       | Structured data (JSON-LD)                                            |
| `src/styles/global.css`    | Colour and type tokens (Archivo, self-hosted) and shared styles      |
| `src/components/`          | One component per section of the home page                           |
| `src/scripts/hole.ts`      | The black hole: light-path tables, shaders and the renderer          |
| `src/scripts/sky.ts`       | Home page hero: the name, the hole and dragging it                   |
| `src/scripts/home.ts`      | Text editor and the message built from a price                       |
| `src/scripts/small-hole.ts`| The small hole on case studies and the 404 page                      |
| `src/scripts/enquiry.ts`   | Enquiry form checks and sending                                      |
| `src/pages/work/`          | Case study pages                                                     |
| `src/pages/og/`            | Social preview images, drawn at build time                           |

## How the black hole behaves

- It stays in the hero and scrolls away with the page. Only its gas turns, at about 30 frames a second, and it
  stops when it is off screen or the tab is hidden.
- The `gl` class on `<html>`, set in `src/layouts/Layout.astro`, turns it on for screens wider than 820px with a
  mouse and WebGL2. Everything else shows a still (`src/assets/hole.jpg`) and never downloads the renderer.
- The name is drawn on the canvas so it can be bent. It is straight until the hole is dragged. The real heading stays in the page for screen readers and
  search.
- With reduced motion the gas does not turn.
- `src/assets/hero.jpg`, used for the home share card, is a screenshot of the hero's canvas. Retake it if the
  hero changes.

## Commands

| Command           | Action                                      |
| :---------------- | :------------------------------------------ |
| `npm install`     | Install dependencies                        |
| `npm run dev`     | Start the dev server at `localhost:4321`    |
| `npm run build`   | Build the production site to `./dist/`      |
| `npm run preview` | Preview the production build locally        |

## Publishing

Every push to `main` builds the site and publishes it to https://muhammad-zaheeb.github.io through GitHub
Pages (`.github/workflows/deploy.yml`).

The workflow sets `SITE_URL`, which is used for canonical links, `og:url`, absolute Open Graph image URLs,
the sitemap, and the `Sitemap:` line in `robots.txt`. Without it the site still builds, but all of those are
left out and the build prints a warning. If the address changes, change it in the workflow:

```sh
SITE_URL=https://example.com npm run build
```
