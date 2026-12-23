# Playable Mbira Suite

[![Total APK downloads](https://img.shields.io/github/downloads/rudemeanguy-pixel/Mbira-app/total?label=APK%20downloads)](https://github.com/rudemeanguy-pixel/Mbira-app/releases) [![Latest version downloads](https://img.shields.io/github/downloads/rudemeanguy-pixel/Mbira-app/latest/total?sort=semver&label=latest%20version)](https://github.com/rudemeanguy-pixel/Mbira-app/releases)

A standalone Vite + React + TypeScript app with six playable instruments, an installable PWA, GitHub Pages hosting, and versioned Android APK releases.

## Instruments

| Hash | Instrument |
| --- | --- |
| `#mbira` | Playable Mbira dzaVadzimu — 23 songs, Mbavarira, Cross-Tuning Mixer Station, latched Variations tab with High Lines. Fresh startup and Factory Reset open **Mbavarira** on a single classic **Mbira (No Buzzer)**; **Mbira (With Buzzer)**, extra boards, and the other songs stay selectable. |
| `#njari` | Playable Njari — Grinnell College gallery #2, 27 keys. Pitches and songs are marked unverified. |
| `#matepe` | Playable Matepe — Kadori’s madebe, numbered by Andrew Tracey (1970). Matepe layouts vary. |
| `#nyunga-nyunga` | Playable Nyunga Nyunga Mbira |
| `#ngoni` | Playable Ngoni |
| `#electric-mbira` | Playable 37-key Electric Mbira — split-body Chris Berry model |

The app opens on Playable Mbira with **Mbavarira**, a single classic **Mbira (No Buzzer)** board, and the machachara buzz toggle off. Use the top switcher to jump between instruments. Switching unmounts the previous instrument so its audio stops, then restores that instrument's saved song, mix, tuning, mode, and variation settings when you return. Each instrument keeps its own working state in `localStorage` (versioned keys, with a safe fallback to factory defaults if stored data is missing or corrupt), so a page reload also brings the session back. Factory Reset on an instrument clears only that instrument's saved state and restores its defaults, including **Mbavarira** with one classic **Mbira (No Buzzer)** on Playable Mbira and **Yiriba** on Playable Ngoni.

The top bar also has a persistent **Pitch** control: **432** / **440** presets plus a fine slider from 428–448 Hz. The suite starts at A = 440 Hz so existing startup sound stays put until you retune. The chosen Hz is stored in `localStorage` and applies live to every instrument, including Playable Mbira Teacher/Mixing Station loops. Playable Mbira Factory Reset restores mix and song defaults and leaves the user's reference pitch unchanged; Mix Undo/Redo likewise leaves pitch alone.

Playable Mbira keeps **Share Mix** and **MIDI** side by side in the main controls bar. **Share Mix** copies a link to the live song, tuning, six mbira slots, hosho, groove, and reference pitch; opening that link loads the mix and shows a banner. **MIDI** opens a **MIDI Keyboard** panel: Connect MIDI, input and output selectors, **Pitch Match** (closest tine for the current tuning and root) or **22-Key Compact MIDI** (22 or 23 keys from C3 across the lower-left, upper-left, and right manuals), MIDI Out, a live note readout, and an on-screen C3–C5 keyboard. Web MIDI is requested only from that Connect button. Browsers without it, including iOS Safari, keep the on-screen keyboard and do not crash. MIDI settings are session-only, so a reload still restores the saved song and mix.

## Live web app

The suite is published at:

**https://rudemeanguy-pixel.github.io/Mbira-app/**

GitHub requires a one-time Pages enablement on a new repository. Open **Settings → Pages → Build and deployment** and choose either:

- **Source: GitHub Actions** (preferred; matches `.github/workflows/pages.yml`), or
- **Source: Deploy from a branch**, branch `gh-pages`, folder `/ (root)`

Merges and pushes to `main` run the CI build check only. They do not replace the live site. Publish Pages with the manual **Deploy GitHub Pages** workflow described in [Releasing & Versioned Builds](#releasing--versioned-builds). After Pages is enabled, the live URL is https://rudemeanguy-pixel.github.io/Mbira-app/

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

Android APKs are published only when you run a versioned release. Each build is stored on its own GitHub Release as `Mbira-app-<version_tag>.apk`, so earlier APKs stay downloadable.

Download a versioned APK from:

- GitHub Releases: https://github.com/rudemeanguy-pixel/Mbira-app/releases
- The matching **Build Android APK** workflow run artifacts: https://github.com/rudemeanguy-pixel/Mbira-app/actions/workflows/android-apk.yml

On the phone, allow installs from the browser or Files app if Android asks, then open the APK.

## Releasing & Versioned Builds

Pushes and pull requests to `main` run **CI** (`npm ci && npm run build`) and leave the live Pages site and existing APK releases unchanged.

**Publish a versioned Android APK**

1. Open **Actions → Build Android APK → Run workflow**.
2. Set `version_tag` (for example `v1.1.0`), leave `git_ref` as `main` or enter a branch, tag, or commit SHA, and optionally add `release_notes`.
3. Run the workflow. It creates a permanent GitHub Release for that tag and uploads `Mbira-app-<version_tag>.apk`. Reusing an existing tag fails so prior builds are kept.

You can also push a `v*` tag (for example `git tag v1.1.0 && git push origin v1.1.0`) to publish that commit as a versioned APK release.

**Publish the live GitHub Pages site**

1. Open **Actions → Deploy GitHub Pages → Run workflow**.
2. Leave `git_ref` as `main`, or enter an older tag or commit SHA to redeploy that build.
3. Run the workflow. This is the only step that updates https://rudemeanguy-pixel.github.io/Mbira-app/.

**Preserve the original Dec 19, 2026 build**

The Playable Mbira update from PR #1 is commit `44d9a390cc7ead95e9234ca706c169e6023c7036`, tagged `v0.1.0-dec19`. Pushing that tag does not rebuild the APK, because the workflow file on that older commit does not listen for tags. To keep that APK downloadable:

1. Open **Actions → Build Android APK → Run workflow** from `main`.
2. Set `version_tag` to `v0.1.0-dec19`, `git_ref` to `44d9a390cc7ead95e9234ca706c169e6023c7036`, and `release_notes` to `Mbira-app v0.1.0 (Dec 19, 2026 — PR #1 baseline: 6-board M1–M6 orchestra, Teacher mode default)`.
3. Download `Mbira-app-v0.1.0-dec19.apk` from the new GitHub Release.

To put that same commit on the live site, run **Deploy GitHub Pages** with `git_ref` `44d9a390cc7ead95e9234ca706c169e6023c7036` or `v0.1.0-dec19`.

## Samples and attribution

Playable Mbira, Njari, and Nyunga Nyunga embed ten CC0 studio Mbira dzaVadzimu recordings as base64 audio. The same WAV files are also published under `public/samples/`.

These recordings come from the **Versilian Community Sample Library (VCSL)**, instrument set *Mbira dzaVadzimu Nyamaropa, Zimbabwe, Low B* — real single-key studio plucks, released as **CC0**. See `public/samples/manifest.json` for per-sample source URLs.

The optional guitar accompaniment (Karigamombe, off by default) uses FreePats **Electric Guitar FSBS (clean)** and **Spanish classical guitar** samples, released as **CC0**. See `public/samples/guitar/CREDITS.txt`. The guitar parts are original parts written in the style of Thomas Mapfumo and Oliver Mtukudzi, not transcriptions. Guitar samples load only when a guitar is switched on.

Playable Mbira also has a separate studied-song box, and the same two pieces are in the main song list. **Marehwarehwa style** is an original mbira, hosho and guitar part in that style, not a transcription of the recording. Mbira and hosho play first; both guitars stay off until switched on in the studied-song box. **Mawungira Enharira (2007 video, title unknown)** is a best-effort reconstruction by ear of an unidentified song, with two mbira parts and hosho and no guitars. Credits and the recording links are shown with each piece.

## Research notes

- [`docs/research/thomas-mapfumo-guitar-study.md`](docs/research/thomas-mapfumo-guitar-study.md) — Thomas Mapfumo and Blacks Unlimited guitar study
- [`docs/research/oliver-mtukudzi-guitar-study.md`](docs/research/oliver-mtukudzi-guitar-study.md) — Oliver Mtukudzi guitar study
- [`docs/research/mtukudzi-top-five-fit.md`](docs/research/mtukudzi-top-five-fit.md) — whether Mtukudzi's top songs fit the app's mbira pieces
- [`docs/research/mawungira-enharira.md`](docs/research/mawungira-enharira.md) — Mawungira Enharira mbira playing at the end of the 2007 video
- [`docs/research/matepe-instrument.md`](docs/research/matepe-instrument.md) — Kadori’s madebe and what remains unverified
- [`docs/research/njari-instrument.md`](docs/research/njari-instrument.md) — Grinnell njari gallery #2 and what remains unverified
- [`docs/research/instrument-photo-sources.md`](docs/research/instrument-photo-sources.md) — photo references used for Matepe, Njari, and the other mbira-family checks
- [`docs/ngoni-study-references.md`](docs/ngoni-study-references.md) — Playable Ngoni listening and practice companion

## Project layout

- `src/instruments/` — the six playable instrument modules
- `src/lib/canvasShim.tsx` — lightweight `grok/canvas` compatibility layer
- `public/` — PWA manifest, service worker, real-photo icons, and CC0 samples
- `resources/` — 1024×1024 master icon and Android launcher assets generated from the mbira photograph (`resources/android-launcher/`)
- `scripts/make-icons.py` — regenerates web, favicon, and Android icons from `resources/mbira-icon-source.jpg`
- `scripts/apply-android-icons.py` — copies the committed launcher icons into the Capacitor `android/` project created in CI
- `.github/workflows/ci.yml` — build check on pushes and pull requests to `main`
- `.github/workflows/pages.yml` — manual GitHub Pages deploy
- `.github/workflows/android-apk.yml` — versioned Capacitor Android APK release
