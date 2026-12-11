# IAC Community Portal — Next.js app

The Next.js (App Router, TypeScript) version of the IAC portal. It replaces the
legacy static site at the repository root page for page; the legacy files stay
in place (and live) until this app is deployed.

## Requirements

Node.js 22+ and npm.

## Commands

Run from this `web/` folder.

| Command                     | What it does                                                                      |
| --------------------------- | --------------------------------------------------------------------------------- |
| `npm install`               | Install dependencies                                                              |
| `npm run dev`               | Dev server at http://localhost:3000                                               |
| `npm run check`             | Prettier, ESLint, Stylelint, TypeScript and unit tests (what CI runs)             |
| `npm run build`             | Production build (standalone Node server)                                         |
| `npm run bundle:standalone` | Copy static assets into `.next/standalone` so it can be uploaded as-is            |
| `npm start`                 | Run the standalone server (after build + bundle)                                  |
| `npm run test:e2e`          | Playwright tests against the standalone server (after build)                      |
| `npm run data:import`       | Re-import data from the legacy site files (while the legacy site is still edited) |
| `npm run format`            | Auto-format everything                                                            |

First e2e run: `npx playwright install chromium`. The community-map test calls
the live Census TIGERweb API, so it needs internet access.

## Pages

| Route                                   | Legacy page                                                |
| --------------------------------------- | ---------------------------------------------------------- |
| `/`                                     | `iac_home.html`                                            |
| `/intro`                                | `intro.html`                                               |
| `/map` (`?view=map` opens on the map)   | `iac_map.html`                                             |
| `/lens` (`/lens/go?q=` jumps to portal) | `lens.html`                                                |
| `/find`                                 | `index.html`                                               |
| `/service-centers/[scid]?zip=`          | `portal.html`                                              |
| `/service-centers/[scid]/profile`       | `community-profile.html`                                   |
| `/service-centers`                      | `community-profile.html?scid=all`                          |
| `/service-centers/[scid]/map`           | `files/neighborhood-map.html`                              |
| `/service-centers/[scid]/viability`     | `viability-calculator.html`                                |
| `/communities/[zip]?scid=`              | `profile.html`                                             |
| `/docs/[slug]`                          | `doc-viewer.html`, `image-doc.html`, `econsensus-doc.html` |
| `/receptionists`                        | `files/receptionists.html`                                 |
| `/styleguide`                           | — (design tokens and components)                           |

Every legacy URL (with its query string) permanently redirects to its new
route — see `src/lib/legacy-redirects.ts`, applied by `src/proxy.ts`. Files under
`/files/…` (documents, images) keep their URLs.

## Data and API

All data lives in `data/` as JSON and is read only through `src/lib/data/`,
validated by the schemas in `src/lib/data/schemas.ts`. Pages and API routes call
those async functions, so moving to a database means reimplementing
`src/lib/data/*` — nothing else changes. A unit test validates every data file
against its schema.

- `data/*.json` — copied from the legacy site by `npm run data:import`.
- `data/portal/*.json` — extracted from scripts hard-coded in `portal.html`
  (business directory, menus, Service Center header copy, trade-area ZIPs) plus
  hand-maintained config: contacts, concern-form options.
- `data/documents.json`, `data/viability_scores.json` — hand-maintained.

| Endpoint                              | Returns                                                    |
| ------------------------------------- | ---------------------------------------------------------- |
| `GET /api/service-centers`            | All Service Centers with location, ZIP count               |
| `GET /api/service-centers/:scid`      | One center: ZIPs, scores, portal copy, viability           |
| `GET /api/communities/:zip`           | One community (ZIP) profile record                         |
| `GET /api/towns/search?q=`            | Town search (single / ambiguous / none) with portal target |
| `GET /api/towns/lens?q=`              | Portal for an exact ZIP or town                            |
| `GET /api/cities/suggest?q=`          | City/ZIP suggestions                                       |
| `GET /api/businesses?category=&scid=` | Directory listings in a center's trade area                |
| `GET /api/boundaries`                 | IAC outlines and the full service area                     |
| `POST /api/concerns` (multipart)      | Submits a Community Concerns Form                          |

Concern submissions (and attachments) are saved as folders under
`IAC_CONCERNS_DIR` (default `web/.data/concerns`, git-ignored). Set it to a
persistent folder outside the deploy directory in production.

## Style guide rules (enforced in CI)

See `/styleguide` for the live reference.

- All colours, fonts and font sizes are design tokens in `src/styles/tokens.css`;
  map/data-viz colours that JavaScript needs are in `src/styles/palette.ts`. Any
  raw value (`#004a99`, `rgb(…)`, `14px` font size, named colours) elsewhere
  fails Stylelint.
- Page families theme the semantic tokens with `data-theme`: default IAC blue,
  `community` green (ZIP profiles), `earth` (IAC-wide report).
- Components are styled with CSS Modules using camelCase class names. Inline
  `style={…}` props fail ESLint.
- A unit test fails if any stylesheet references a `var(--token)` that
  `tokens.css` does not define.

## Deployment

`output: "standalone"` builds a self-contained Node server, so the app runs on
any Node host (e.g. a cPanel Node.js app or a VPS). After `npm run build &&
npm run bundle:standalone`, upload `.next/standalone/` (it includes `data/`) and
run `node server.js` with `PORT` set. Avoid Vercel-only features.

Office documents (`.docx`/`.pptx`) display through Google's viewer, which needs
the site at a public URL — they won't render on localhost.
