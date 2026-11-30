# Portfolio

Static portfolio site for Muhammad Zaheeb, built with Astro, Tailwind CSS and TypeScript.

## Where things live

| Path                    | What it holds                                                         |
| :---------------------- | :-------------------------------------------------------------------- |
| `src/data/site.ts`      | All content: projects, prices, terms, research and contact details    |
| `src/data/schema.ts`    | Structured data (JSON-LD)                                             |
| `src/styles/global.css` | Colour and type tokens (Bodoni Moda and IBM Plex Sans, self-hosted)   |
| `src/components/`       | One component per section of the home page, plus the annotated plate  |
| `src/scripts/`          | The helper that pauses animation when it is unseen                    |
| `src/pages/work/`       | Case study pages                                                      |
| `src/pages/og/`         | Social preview images, drawn at build time                            |

Motion rules: looping animation stops when it is off screen or the tab is hidden, and every
animation has a still, final-state version for visitors who ask for reduced motion. The live
renderer is only loaded while a mouse rests on the Event Horizon plate on a wide screen.

The portrait (`src/assets/zaheeb-cutout.webp`) is a cut-out with a transparent background, meant to
sit directly on the page colour.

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
