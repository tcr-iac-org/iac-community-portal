# IAC Community Portal — Next.js app

The Next.js (App Router, TypeScript) rewrite of the IAC portal. The legacy static
site still lives at the repository root and stays live until each page is ported
here; see the migration plan for phases.

## Requirements

Node.js 22+ and npm.

## Commands

Run from this `web/` folder.

| Command                     | What it does                                                                                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm install`               | Install dependencies                                                                                        |
| `npm run dev`               | Dev server at http://localhost:3000                                                                         |
| `npm run check`             | Prettier, ESLint, Stylelint, TypeScript and unit tests (what CI runs)                                       |
| `npm run build`             | Production build (standalone Node server)                                                                   |
| `npm run bundle:standalone` | Copy static assets into `.next/standalone` so it can be uploaded as-is                                      |
| `npm start`                 | Run the standalone server (after build + bundle)                                                            |
| `npm run test:e2e`          | Playwright tests against the standalone server (after build). First time: `npx playwright install chromium` |
| `npm run format`            | Auto-format everything                                                                                      |

## Style guide rules (enforced in CI)

- All colours, fonts and font sizes are design tokens in `src/styles/tokens.css`.
  Any raw value (`#004a99`, `rgb(…)`, `14px` font size, named colours) anywhere
  else fails Stylelint.
- Components are styled with CSS Modules (`*.module.css`) using camelCase class
  names. Inline `style={…}` props fail ESLint.
- A unit test fails if any stylesheet references a `var(--token)` that
  `tokens.css` does not define.

## Deployment

`output: "standalone"` builds a self-contained Node server, so the app runs on
any Node host (e.g. a cPanel Node.js app or a VPS). After `npm run build &&
npm run bundle:standalone`, upload `.next/standalone/` and run
`node server.js` (set `PORT` as needed). Avoid Vercel-only features.
