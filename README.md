# Studymaxxing

A calm, cute study timer. Pick a study buddy, start the timer, and watch its brain grow as you study.

- Stopwatch with start, pause, resume and finish. It survives refreshes and counts by timestamps, so it stays accurate in a background tab.
- Six characters (Cat, Dog, Alien, Robot, Penguin, Fox) that unlock as your brain grows, in six body colors.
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

## Android (Google Play)

The app is wrapped with [Capacitor](https://capacitorjs.com). Requirements: Android Studio (includes the Android SDK and a JDK).

```bash
npm run android:open     # builds the web app, syncs it into android/, opens Android Studio
```

In Android Studio: *Build → Generate Signed App Bundle / APK → Android App Bundle*, create (and safely back up) an upload keystore, and upload the `.aab` in Google Play Console. Bump `versionCode` and `versionName` in `android/app/build.gradle` for every release. After changing `assets/*.png`, run `npm run assets`.

Store listing text, data-safety answers and a privacy policy (`/privacy.html`) are in `docs/play-store-listing.md`.

## Notes

- Study time is added to your growth when you press **Finish**. The timer keeps running until you pause or finish.
- Data lives only in the browser it was created in. Clearing site data resets progress.

## iOS

The iOS project lives in `ios/` (Capacitor, Swift Package Manager, no CocoaPods needed).

```bash
npm run ios:open   # builds the web app, syncs it into ios/, opens Xcode
```

In Xcode: select the *App* target → *Signing & Capabilities* → choose your Apple ID as the team, pick your iPhone (or a simulator) and press Run. A free Apple ID is enough to install on your own device (valid for 7 days). Publishing to the App Store needs a paid Apple Developer account.
