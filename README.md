# iac-community-portal
IAC Community Portal Website

## Layout

- Repository root — the current (legacy) static site. Run it with `node server.js`
  and open http://localhost:8080.
- [`web/`](web/) — the Next.js app replacing it. Every legacy page is ported and
  every legacy URL redirects to its new route. See [`web/README.md`](web/README.md).

While both exist, data edits to the legacy JSON files can be copied into the
app with `npm run data:import` (from `web/`).
