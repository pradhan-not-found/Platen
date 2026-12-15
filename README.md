<p align="center"><img src=".github/banner.png" alt="Platen" width="600"></p>

# Platen

## About

<p align="center"><img src=".github/about.png" alt="Platen is a typewriter for letters that matter. Write slowly, on a sheet that keeps every keystroke, then send it to someone who will watch it type itself out, the way it was written." width="100%"></p>

- `/` — landing page
- `/write` — the typewriter: type with your keyboard, share a link, download the sheet as PNG
- `/app` — the pocket typewriter (installable PWA; on desktop it shows a phone preview + QR code)

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

Letters travel inside the link (`/write#letter=…`), so nothing is stored on a server.

Optional assets: licensed fonts go in `public/fonts`, recorded typewriter sounds in `public/sounds` (see the READMEs there). Without them, the app uses fallback fonts and synthesized sound.
