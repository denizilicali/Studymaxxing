# Studymaxxing

A calm, cute study timer. Pick a study buddy, start the timer, and watch its brain grow as you study.

- Stopwatch with start, pause, resume and finish. It survives refreshes and counts by timestamps, so it stays accurate in a background tab.
- Six characters (Cat, Bunny, Bear, Frog, Penguin, Duck) that unlock as your brain grows, in six body colors.
- Daily goal: your buddy fills with color as you study toward it.
- Five growth levels based on total finished study time (1h, 3h, 6h and 10h thresholds).
- Study summary: totals, the last seven days and recent sessions.
- No account, no backend, no tracking. Everything is stored in your browser's `localStorage`.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit and UI tests
npm run check    # type-check, tests and production build
```

Stack: React, TypeScript, Tailwind CSS, Vite, Vitest.

## Deploy

The site is static (`dist/`) and uses relative paths, so it works from any sub-path.

**GitHub Pages:** in the repository settings, set *Pages → Source* to *GitHub Actions*. Every push to `main` then runs the checks and deploys (`.github/workflows/deploy.yml`).

**Anywhere else:** run `npm run build` and upload the `dist/` folder (Netlify, Vercel, Cloudflare Pages, any static host).

## Notes

- Study time is added to your growth when you press **Finish**. The timer keeps running until you pause or finish.
- Data lives only in the browser it was created in. Clearing site data resets progress.
