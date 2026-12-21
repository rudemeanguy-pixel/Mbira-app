# Playable Mbira Suite

A standalone Vite + React + TypeScript app with six playable instruments, an installable PWA, GitHub Pages hosting, and an automatic Android APK build.

## Instruments

| Hash | Instrument |
| --- | --- |
| `#mbira` | Playable Mbira dzaVadzimu — 23 songs, Māhealani Uchiyama Mbavarira + B2x key, Cross-Tuning Mixer Station, latched Variation Mixer |
| `#njari` | Playable Njari Mbira — two-board Kushaura + Kutsinhira view, bottom-right bass row |
| `#matepe` | Playable Matepe Mbira |
| `#nyunga-nyunga` | Playable Nyunga Nyunga Mbira |
| `#ngoni` | Playable Ngoni |
| `#electric-mbira` | Playable 37-key Electric Mbira — split-body Chris Berry model |

The app opens on Playable Mbira. Use the top switcher to jump between instruments. Switching unmounts the previous instrument so its audio stops.

## Live web app

The suite is published at:

**https://rudemeanguy-pixel.github.io/Mbira-app/**

GitHub requires a one-time Pages enablement on a new repository. Open **Settings → Pages → Build and deployment** and choose either:

- **Source: GitHub Actions** (preferred; matches `.github/workflows/pages.yml`), or
- **Source: Deploy from a branch**, branch `gh-pages`, folder `/ (root)`

The workflow already publishes the built site to the `gh-pages` branch on every push to `main`. After Pages is enabled, the live URL is https://rudemeanguy-pixel.github.io/Mbira-app/

Local development:

```bash
npm install
npm run dev
```

Production build:

```bash
npm install
npx tsc --noEmit
npm run build
```

GitHub Pages uses `base: '/Mbira-app/'`. Capacitor Android builds with `VITE_BASE=./` so asset URLs stay relative.

## Install as a PWA

The site is an installable Progressive Web App (`Playable Mbira Suite` / `Mbira App`).

**iPhone (Safari)**

1. Open https://rudemeanguy-pixel.github.io/Mbira-app/ in Safari.
2. Tap the Share button.
3. Tap **Add to Home Screen**.
4. Confirm the name **Mbira App**.

**Android (Chrome)**

1. Open https://rudemeanguy-pixel.github.io/Mbira-app/ in Chrome.
2. If the **Install App** button appears in the top bar, tap it.
3. Otherwise open the Chrome menu and choose **Install app** or **Add to Home screen**.

Once installed, the service worker caches the app shell so the suite can open offline after the first visit.

## Android APK

Every push to `main` (and manual **Actions → Build Android APK → Run workflow**) builds a debug APK with Capacitor.

Download **Mbira-app-debug.apk** from either:

- The rolling GitHub Release: https://github.com/rudemeanguy-pixel/Mbira-app/releases/tag/latest-apk
- The latest **Build Android APK** workflow run artifacts: https://github.com/rudemeanguy-pixel/Mbira-app/actions/workflows/android-apk.yml

On the phone, allow installs from the browser or Files app if Android asks, then open the APK.

## Samples and attribution

Playable Mbira, Njari, and Nyunga Nyunga embed ten CC0 studio Mbira dzaVadzimu recordings as base64 audio. The same WAV files are also published under `public/samples/`.

These recordings come from the **Versilian Community Sample Library (VCSL)**, instrument set *Mbira dzaVadzimu Nyamaropa, Zimbabwe, Low B* — real single-key studio plucks, released as **CC0**. See `public/samples/manifest.json` for per-sample source URLs.

## Project layout

- `src/instruments/` — the six playable instrument modules
- `src/lib/canvasShim.tsx` — lightweight `grok/canvas` compatibility layer
- `public/` — PWA manifest, service worker, real-photo icons, and CC0 samples
- `resources/` — 1024×1024 master icon and Android launcher assets generated from the mbira photograph (`resources/android-launcher/`)
- `scripts/make-icons.py` — regenerates web, favicon, and Android icons from `resources/mbira-icon-source.jpg`
- `scripts/apply-android-icons.py` — copies the committed launcher icons into the Capacitor `android/` project created in CI
- `.github/workflows/pages.yml` — GitHub Pages deploy
- `.github/workflows/android-apk.yml` — Capacitor Android APK build
