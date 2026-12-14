# Google Play listing (copy and paste)

**App name (max 30):** Studymaxxing: Study Timer

**Short description (max 80):**
A calm study timer. Study, and watch your cute buddy's brain grow.

**Full description (max 4000):**
Studymaxxing is a simple, calm study timer with a tiny companion.

Pick a study buddy, press Start, and focus. Every session you finish makes your buddy's brain a little bigger. There is nothing to manage, no feeds and no pressure: just you, a timer and a friendly little character.

• Simple stopwatch: start, pause, resume and finish. It keeps counting accurately even if you switch apps or close it.
• Six study buddies: Cat, Dog, Alien, Robot, Penguin and Fox, in six soft colors. New friends unlock as your brain grows.
• Daily goal: your buddy fills with color as you work toward your goal.
• Five growth stages: every finished session counts, even short ones. Taking breaks or missing a day never takes progress away.
• Study summary: your total time, the last seven days and recent sessions at a glance.
• Private by design: no account, no ads, no tracking. Your data stays on your device.

Study time is only a way to see your effort. It does not measure how smart you are. Be kind to yourself and keep going.

**Category:** Education (alternative: Productivity)
**Tags:** study timer, focus, student
**Contact:** use your own email in Play Console
**Privacy policy URL:** https://denizilicali.github.io/Studymaxxing/privacy.html

## Data safety form answers
- Does your app collect or share any required user data types? **No**
- Is all of the user data collected by your app encrypted in transit? Not applicable (no data collected)
- Do you provide a way for users to request that their data be deleted? Not applicable (data is local only)

## Content rating questionnaire
No violence, no user-generated content, no ads, no purchases, no location. Expected: Everyone.

## Graphics (ready in `store/`)
- App icon 512x512: `store/icon-512.png`
- Feature graphic 1024x500: `store/feature-graphic-1024x500.png`
- Phone screenshots (upload all five, in this order): `store/screenshots/01-study.jpg`, `02-customize.jpg`, `03-summary.jpg`, `04-fully-grown.jpg`, `05-level-up.jpg`

## Release checklist
1. Create an upload keystore once (Android Studio: Build > Generate Signed App Bundle > Create new, or `keytool`). Back it up and its passwords somewhere safe; never commit it.
2. Create `android/keystore.properties` (git-ignored):
   ```
   storeFile=/absolute/path/to/upload-keystore.jks
   storePassword=...
   keyAlias=...
   keyPassword=...
   ```
3. Build the bundle: `npm run android:release` (writes `android/app/build/outputs/bundle/release/app-release.aab`).
4. Play Console: create app, fill the listing from this file, upload the `.aab` to a closed testing track, add testers, complete Data safety + Content rating + Target audience (13+ / not designed for children) + Ads (none).
5. For every update increase `versionCode` in `android/app/build.gradle`.

## Account note
New personal Play Console accounts must run a closed test with at least 12 testers for 14 days before applying for production access.
