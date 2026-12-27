# Playable Mbira

[![Total APK downloads](https://img.shields.io/github/downloads/rudemeanguy-pixel/Mbira-app/total?label=APK%20downloads)](https://github.com/rudemeanguy-pixel/Mbira-app/releases) [![Latest version downloads](https://img.shields.io/github/downloads/rudemeanguy-pixel/Mbira-app/latest/total?sort=semver&label=latest%20version)](https://github.com/rudemeanguy-pixel/Mbira-app/releases)

A standalone Vite + React + TypeScript app for playable Shona Mbira dzaVadzimu, with hosho, harmony-locked Karigamombe guitars, an installable PWA, GitHub Pages hosting, and versioned Android APK releases.

**v5.8.0** focuses solely on **mbira dzavadzimu**. Nyunga Nyunga, Njari, and Matepe are other mbira types; Ngoni and Electric Mbira also belong to the wider suite. Those instruments stay available in live **v5.4.0** and earlier versioned builds.

## Instrument

| Hash | Instrument |
| --- | --- |
| `#mbira` | Playable Mbira dzaVadzimu — 24 songs, Nhemamusasa 3, Cross-Tuning Mixer Station, and one combined **Mixing Station & Variations** triangle with High Lines. Fresh startup and Factory Reset open **Nhemamusasa 3 (Exact)** on Gandanga A with M1–M4 active on the **22-key** board; **23-key** (adds `R9`), **24-key** (adds `R9` and `R10`), **26-key**, and **28-key** stay selectable. Each teaching board has compact mix controls that stay in sync with the Mixing Station below. **Mbavarira**, **Mbira (No Buzzer)**, extra boards, and the other songs stay selectable. |

Old bookmarks such as `#njari`, `#matepe`, `#nyunga-nyunga`, `#ngoni`, and `#electric-mbira` open Playable Mbira.

The app opens on Playable Mbira with **Nhemamusasa 3 (Exact)** on Gandanga A, M1–M4 active, and the machachara buzz toggle on. M1–M13 default to **Mbira (With Buzzer)**, including newly added boards. Hosho starts off at volume 0. Playable Mbira keeps its working state in `localStorage` (versioned keys, with a safe fallback to factory defaults if stored data is missing or corrupt), so a page reload also brings the session back. Factory Reset restores that same Nhemamusasa 3 mix. Older `?mix=` links still decode omitted fields with the v5.4 wire defaults.

The top bar has the **v5.8** badge and a persistent **Pitch** control: **432** / **440** presets plus a fine slider from 428–448 Hz. The app starts at A = 440 Hz so existing startup sound stays put until you retune. The chosen Hz is stored in `localStorage` and applies live to Playable Mbira Teacher/Mixing Station loops. Playable Mbira Factory Reset restores mix and song defaults and leaves the user's reference pitch unchanged; Mix Undo/Redo likewise leaves pitch alone.

The Teacher & Mixing Station caption has a clickable **Root** button. Changing the root transposes M1–M13 together and updates the note/frequency readout without restarting a running loop.

The Mixing Station supports a **13-piece ensemble (M1–M13)**. **+ Add Mbira** walks through M13. M11 is a second high counter-line, M12 a second bass interlock, and M13 a +1 oct solo, all off until added. Orchestra headroom and mix drive step down again past 10 boards so 13 buzzing mbiras stay clearer and less likely to clip.

**One Button at a Time** makes one harmonious mix change per click and records it on Mix Undo/Redo. The **Mixing Station & Variations** triangle sits below the instrument boards, collapsed by default. It holds the Auto Mixer and the original Variations controls together: a compact **Spotlight** row (**Balanced**, **High Lines**, **Bass Speak**, **Call & Response**), **Hold Groove**, high-line players, **Set Beat · Core**, flavor mixer, Circle Size, Variation, Go Low · Go High, and Gone With Them. **Bira Flow** is a four-button row: **Begin Bira** opens near 81% of the saved tempo on M1, then brings in M2, hosho, and the saved ensemble across 7 full 48-pulse cycles while the BPM eases to the saved target; **Gently Fade** exhales M3–M13 back to the core and eases BPM home; **Hard Return to Core** instantly restores the M1/M2 foundation; **Finish Song** slows and fades the cycle, then restores saved BPM and gains. All four keep the current song, tuning, and locked root. Four rotary knobs: **Circle Size** (1–13), **Variation** (1–100 deterministic harmonious states), **Go Low · Go High** (−100 to +100, default 0; M1 stays the harmonic anchor), and **Gone With Them** (`0` Still, `1–33` Breathing, `34–66` Full Bira, `67–100` Gone With Them). Deeper Gone With Them states hold longer across full cycles instead of jumping every half-bar. With 6+ voices, High Lines and Go High share one cap of at most 2–3 high-line / +1 oct voices. **Set Beat · Core** restores the written 48-pulse pattern and leaves the **1 / 0.1 BPM** tempo controls alone. Tempo steps by **1 BPM** or **0.1 BPM** from 40–200. **Vary Instruments** stays off by default so pure With Buzzer listening remains the default; when it is on, one-button and drift may swap a secondary voice through the existing Sound selector instruments while M1/M2 stay on With Buzzer.

Playable Mbira keeps **Share Mix** and **MIDI** side by side in the main controls bar. **Share Mix** copies a link to the live song, tuning, six mbira slots, hosho, groove, and reference pitch; opening that link loads the mix and shows a banner. Existing `?mix=` links omit a key-count field and still open the **22-key** board, so their sound stays the same: every built-in song uses only `L1–L7`, `B1–B7`, and `R1–R8`. **MIDI** opens a **MIDI Keyboard** panel: Connect MIDI, input and output selectors, **Pitch Match** (closest tine for the current tuning and root) or **Compact MIDI** (22–25 keys from C3 across the lower-left, upper-left, and right manuals, including `R9`/`R10` and optional `B2x` when those tines are on the board), MIDI Out, a live note readout, and an on-screen C3–C5 keyboard. Web MIDI is requested only from that Connect button. Browsers without it, including iOS Safari, keep the on-screen keyboard and do not crash. MIDI settings are session-only, so a reload still restores the saved song and mix.

`R9` is the exact octave above `R2`, and `R10` is the exact octave above `R3`, using the same cents and equal-temperament math as every other tine. High-nhetete layout credit: Mugove wekwa Chigwedere / Gwenyambira (mwana) wa Chigwedere, *Zimbabwe Mbira* (Dr. P. Chigwedere). Cosmas Magaya’s traditional 23-key mbira ends at `R9` ([Mahororo Kushaura 3](https://www.youtube.com/watch?v=coNnSWdusiY), 09:54–10:45).

**v6.6** adds compact mix controls on each teaching board (volume, pan, mute) that write the same mix state as the Mixing Station below. It also adds **26-key** and **28-key** learning boards modeled on William’s mbira photograph (the app icon). The repo has no measured chart for that instrument; extra keys continue the R9/R10 octave rule and are not a documented transcription. Details: [`docs/extended-mbira-layouts.md`](docs/extended-mbira-layouts.md).

v6.6 also adds master-style controls, a clip launcher, local listen/match, optional voice commands, interlocking High Lines, one-hand phrase variations, a gradual performance path, and a provisional 28-key learning board. Style settings and generated variations are inspired or new, not transcriptions.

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

The site is an installable Progressive Web App (`Playable Mbira` / `Mbira App`).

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

Each versioned Android APK is a **separate app**. Installing `Mbira Bliss v6.5.0` does not overwrite `Mbira Bliss v5.6.0` or `Playable Mbira v5.4.0`, and those versions can stay on the phone together. Details, filenames, and rebuild steps are in [`docs/android-standalone-apks.md`](docs/android-standalone-apks.md).

Download a versioned APK from:

- GitHub Releases: https://github.com/rudemeanguy-pixel/Mbira-app/releases
- The matching **Build Android APK** workflow run artifacts: https://github.com/rudemeanguy-pixel/Mbira-app/actions/workflows/android-apk.yml

On the phone, allow installs from the browser or Files app if Android asks, then open the APK. Older APKs published before side-by-side packaging still share one Android package id; use a `-standalone.apk` rebuild when you want that older version to sit beside a newer install.

## Releasing & Versioned Builds

Pushes and pull requests to `main` run **CI** (`npm ci && npm run build`) and leave the live Pages site and existing APK releases unchanged.

**Publish a versioned Android APK**

1. Open **Actions → Build Android APK → Run workflow** from `main` (or from the branch that contains the side-by-side packaging workflow).
2. Set `version_tag` (for example `v1.1.0` or `v6.5.0`), leave `git_ref` as `main` or enter a branch, tag, or commit SHA, optionally set `version_label`, and optionally add `release_notes`.
3. Leave **Attach the APK to a GitHub Release** enabled unless you only want a workflow artifact.
4. Run the workflow. A new tag creates a permanent GitHub Release and uploads `Mbira-app-<version_tag>.apk`. If that original filename is already published, the workflow keeps it and attaches `Mbira-app-<version_tag>-standalone.apk` instead.

You can also push a `v*` tag (for example `git tag v1.1.0 && git push origin v1.1.0`) to publish that commit as a versioned APK release.

To rebuild a beloved older version as its own installable app, run the same workflow with that version's `version_tag` and `git_ref`. Examples: `v3.0.0`, `v4.0.0`, `v5.0.0`, `v5.4.0`, `v5.6.0`, or the Dec 19 baseline `v0.1.0-dec19` at commit `44d9a390cc7ead95e9234ca706c169e6023c7036`. See [`docs/android-standalone-apks.md`](docs/android-standalone-apks.md).

**Publish the live GitHub Pages site**

1. Open **Actions → Deploy GitHub Pages → Run workflow**.
2. Leave `git_ref` as `main`, or enter an older tag or commit SHA to redeploy that build.
3. Run the workflow. This is the only step that updates https://rudemeanguy-pixel.github.io/Mbira-app/.

**Preserve the original Dec 19, 2026 build**

The Playable Mbira update from PR #1 is commit `44d9a390cc7ead95e9234ca706c169e6023c7036`, tagged `v0.1.0-dec19`. Pushing that tag does not rebuild the APK, because the workflow file on that older commit does not listen for tags. To keep that APK downloadable:

1. Open **Actions → Build Android APK → Run workflow** from `main`.
2. Set `version_tag` to `v0.1.0-dec19`, `git_ref` to `44d9a390cc7ead95e9234ca706c169e6023c7036`, and `release_notes` to `Mbira-app v0.1.0 (Dec 19, 2026 — PR #1 baseline: 6-board M1–M6 orchestra, Teacher mode default)`.
3. Download the published APK from the GitHub Release. The side-by-side build uses its own package id, so it can sit beside later versions.

To put that same commit on the live site, run **Deploy GitHub Pages** with `git_ref` `44d9a390cc7ead95e9234ca706c169e6023c7036` or `v0.1.0-dec19`.

## Samples and attribution

Playable Mbira embeds ten CC0 studio Mbira dzaVadzimu recordings as base64 audio. The same WAV files are also published under `public/samples/`.

These recordings come from the **Versilian Community Sample Library (VCSL)**, instrument set *Mbira dzaVadzimu Nyamaropa, Zimbabwe, Low B* — real single-key studio plucks, released as **CC0**. See `public/samples/manifest.json` for per-sample source URLs.

The optional guitar accompaniment (Karigamombe only, off by default) is **synthesized in software**. The guitar parts are original parts written in the style of Thomas Mapfumo and Oliver Mtukudzi, not transcriptions. No guitar recording is used. On every other song the guitar controls stay locked and muted, with the status **Locked · Karigamombe only**.

The optional ngoma layer is **synthesized ngoma (no CC0 Zimbabwean ngoma recording available yet)**. It is off by default. The low voice sits near 95 Hz, the mid open tone near 170 Hz, and the soft muted/slap near 320–420 Hz; those ranges are design choices, not measured drum tunings. No conga, bongo, djembe, darbuka, or other non-Zimbabwean drum sample is used. The only v1 pattern is **Soft pulse (placeholder — not a transcription)**. It is a quiet guide pulse under hosho, not a master-drummer transcription, and it is not *mhande*, *dinhe*, *dandanda*, or *jiti* dance-drumming.

## Credits, Provenance & Sources

Here's my thank you to the music in order of my exposure. Thank you world rhythm festival in Seattle where I first heard mbira. And thank you that whole Seattle crew or the whole pac norwest . Bira scene. Thank you Dumi Sanimarie . For bringing this music out of Africa. Thank you zim fest. For continually exposing the youth. Thank you Africa. Thank you Zimbabwe. Thank you to all the ancestors.  Thank you to all the mbira makers out there.  Thank you to all of the mbira players out there. For keeping the sacred tradition alive.  This music is older than we think or are told. I'm sure it's from before the great flood.  But they claim it's at least a thousand years. May it live on for the next thousand. ! Thank you mbira dzenharira . Your 2006 tour change my life! You know that I'm an mbira player now!   Thank you vadzimu! thank you God!

The app footer always shows clickable credits for [Mbira Magic (`mbira.online`)](https://mbira.online/), [Sympathetic Resonances](https://sympathetic-resonances.org/), and [VCSL (CC0)](https://github.com/sgossner/VCSL). Open **About & Sources** for the full record. Structured provenance lives in `src/data/sources.ts`.

Mbira Bliss is a personal learning and listening instrument for Shona mbira dzavadzimu. It is a study companion, never a replacement for real instruments, gwenyambira teachers, or community gatherings. If a credit, link, tuning note, or transcription should be corrected, expanded, or removed, please [open an issue](https://github.com/rudemeanguy-pixel/Mbira-app/issues).

### Acknowledgments

- **The ancestors (*vadzimu*), Africa, Zimbabwe, and mbira makers & players.**
- **Mbira dzeNharira**, founded and led by **Tendayi “Samaita” Gahamadze** ([Wikipedia](https://en.wikipedia.org/wiki/Mbira_dzeNharira), [Mbira Junction members](https://www.mbirajunction.com/artist/dzenharira/member.htm), [Samaita legacy](https://tendayigahamadze.org/samaita-legacy)). Documented original-lineup members include Crispen Mujongondi and Micah Munhemo / Munemo, with former Mawungira member Tonderai Ndava.
- **Nyamasvisva** (**Nyamasvisva MaAfrica**; *The Herald* prints *Tichaona “Nyamasvisva” MaAfrica*, while Mbira Junction / Afromix print *Wilfred*), original Mbira dzeNharira / Mawungira eNharira ([Music In Africa](https://musicinafrica.net/directory/nyamasvisva/)).
- **Dumisani “Dumi” Maraire & the Pacific Northwest Community** — World Rhythm Festival (Seattle), Zimfest ([performers](https://zimfest.org/festival/performers/)), Kutsinhira Cultural Arts Center ([ndangariro](https://kutsinhira.org/ndangariro/)), and Kutandara ([visiting artists](https://kutandara.org/visiting-artists/)).
- **Zimbabwean master musicians & ensembles studied**, including Ambuya Stella Chiweshe, Garikayi Tirikoti, Tute and Irene Chigamba, Cosmas Magaya, Forward Kwenda, and the other masters named in About & Sources.
- **Mugove wekwa Chigwedere / Gwenyambira (mwana) wa Chigwedere** (*Zimbabwe Mbira*, Dr. P. Chigwedere) and **Cosmas Magaya** ([Mahororo Kushaura 3](https://www.youtube.com/watch?v=coNnSWdusiY), 09:54–10:45): 23/24-key high-nhetete (`R9`/`R10`) layout credit.
- **Chaka Chawasarira** — Nhimutimu story credit for the Chemutengure teaching skeleton.
- **Māhealani Uchiyama** — *The Sky That Covers Us All* (2013): `mbavarira_mahealani` audio-analyzed pattern and measured A Gandanga intervals ([recording](https://youtu.be/Gv26W11BSZQ)).
- **MBIRA, oral archives & teaching sites studied** — [MBIRA / Erica Azim](https://mbira.org/what-is-mbira/mbira-music/shona-mbira-music/), [Sekuru’s Stories](https://sekuru.org/nziyo/), [Tinotenda](https://tinotenda.org/pieces.htm), [Mbira Junction](https://www.mbirajunction.com/artist/garikai/e_top.htm), [PlayMbira](https://playmbira.com/garikayi), and [Chris Berry](https://chrisberry.world).
- **Scholars, writers & ethnomusicologists**, including Paul Berliner, Hugh Tracey, Tute Chigamba, and the studies named in About & Sources.
- **Paul Berliner** — *The Soul of Mbira*: *Nhemamusasa* transcriptions (`nhemamusasa`, `nhemamusasa2`, `nhemamusasa3`) via [sympathetic-resonances.org/view_piece/123](https://sympathetic-resonances.org/view_piece/123).
- **Hugh Tracey** (1963 average Nyamaropa cents) and **Tute Chigamba** (Gandanga interval framing). The exact published Gandanga measurement citation is still to be verified.
- **Andy Fowler / Mbira Magic** — [mbira.online](https://mbira.online/): 7-chord progression framework (`P1`–`P7` + raised `P1`), public song repertoire/masters reference pages, and *Mbira Song Book 1* transcription of *Bhuka Tiende Variations* (`bukatiende`). Any material included from *Mbira Song Book 1* / `mbira.online` is credited here and will be updated or removed on request.
- **Stefan Franke / Sympathetic Resonances** — [sympathetic-resonances.org](https://sympathetic-resonances.org/): archive hosting the [*Nhemamusasa*](https://sympathetic-resonances.org/view_piece/123) and [*Bhuka Tiende Variations*](https://sympathetic-resonances.org/view_piece/654) transcriptions.

### Song cycles

Exact key-by-key transcriptions (5):

- `nhemamusasa`, `nhemamusasa2`, `nhemamusasa3` — Paul Berliner, *The Soul of Mbira*, via [sympathetic-resonances.org/view_piece/123](https://sympathetic-resonances.org/view_piece/123)
- `bukatiende` — Andy Fowler / Mbira Magic, *Mbira Song Book 1*, via [sympathetic-resonances.org/view_piece/654](https://sympathetic-resonances.org/view_piece/654)
- `chemutengure` — FFT-verified teaching skeleton (Kushaura + basic 4-bass Kutsinhira). Mugove wekwa Chigwedere / Gwenyambira (mwana) wa Chigwedere (*Zimbabwe Mbira*, Dr. P. Chigwedere); Nhimutimu story credit: Chaka Chawasarira. Lessons: [Kushaura 2](https://www.youtube.com/watch?v=zk-eShwNXnk) and [Kutsinhira 1 Basics](https://www.youtube.com/watch?v=GQfHAgLi8w4). Not a full performance transcription.

Audio-analyzed recording (1):

- `mbavarira_mahealani` — Māhealani Uchiyama, 2013, [recording](https://youtu.be/Gv26W11BSZQ)

Algorithmic chord-progression patterns (18): `bangiza`, `nyamaropa`, `karigamombe`, `mahororo`, `chaminuka`, `chakwi`, `mbavarira`, `taireva`, `nyamamusango`, `marenje`, `dande`, `shumba`, `chipembere`, `nhimutimu`, `karimugomba`, `shumbayemukwasha`, `guruswa`, `nhemamusasayepasi`. These are generated from the 7-chord progression system (`P1`–`P7` + raised `P1`) popularized by Andy Fowler / Mbira Magic ([mbira.online](https://mbira.online/)). They are not note-for-note master transcriptions. The `masters` lists reflect lesson versions catalogued from public `mbira.online` pages.

### Tunings

- `nyamaropa`, `magaya`, `dongonda`, `nhemamusasa`: `[0, 162, 343, 516, 684, 852, 1030]` — Hugh Tracey 1963 average Nyamaropa cents. `magaya` uses the Cosmas Magaya Bb pitch reference; `nhemamusasa` uses workshop B pitch.
- `gandanga`, `nemakonde`, `bass_nemakonde`: `[0, 121, 297, 456, 652, 777, 953]` — labeled as Tute Chigamba Gandanga intervals; published measurement citation to be documented.
- `gandanga_mahealani`: `[0, 110, 300, 512, 670, 808, 990]` — measured from Māhealani Uchiyama’s 2013 recording (`A3 = 220.4 Hz`).
- `dambatsoko`, `mahororo`, `katsanzaira`, `mazingizi`, `saungweme`, `nyunganyunga`, `chakwi`, `bangiza`, `nyabango`, `taireva`: preset interval tables. Published measurement / recording citation pending. Descriptive notes already in the app (Mujuru clan, “first gentle rain,” Garikayi orchestra modal rotations) stay separate from formal measurement citation.

### Sound sources

- Mbira (`real_mbira`, With and No Buzzer): 10 CC0 single-tine studio recordings from **Versilian Community Sample Library (VCSL)**, *Mbira dzaVadzimu Nyamaropa, Zimbabwe, Low B* ([github.com/sgossner/VCSL](https://github.com/sgossner/VCSL); per-sample URLs in `public/samples/manifest.json`), pitch-shifted across keys.
- Resonator buzz and pure synth mbira voices: synthesized in Web Audio.
- Guitars (Karigamombe electric and Tuku-style acoustic): synthesized in software. Original Chimurenga electric / Tuku-style acoustic patterns written for Karigamombe. No guitar recording is used.
- Hosho: synthesized in Web Audio (no recording).
- Ngoma: synthesized ngoma (no CC0 Zimbabwean ngoma recording available yet). Frequency ranges (~95 Hz, ~170 Hz, 320–420 Hz) are design choices, not measured drum tunings. No non-Zimbabwean drum samples are substituted.

### Ngoma context & study lead

- **MBIRA (Erica Azim)**, [*Shona Mbira Music*](https://mbira.org/what-is-mbira/mbira-music/shona-mbira-music/): “In some areas, a drum played softly may also be included.”
- **Othnell “Mangoma” Moyo**, [*Types of Ngoma in Zimbabwe Part 1*](https://ngomamusicanddance.art.blog/2020/06/02/type-of-ngoma-in-zimbabwe/) (2 Jun 2020): two differently pitched bira drums and a *kutsinhira* relationship. The default Low + high response voice is inspired by that description, not transcribed from it.
- **Vimbai Chamisa** (2017), *African Music* 10(3), pp. 45–61, DOI [10.21504/amj.v10i3.2195](https://doi.org/10.21504/amj.v10i3.2195): dance-drumming genres such as *mhande*, *dinhe*, and *dandanda* are distinct from mbira dzavadzimu accompaniment and are not shipped here.
- **Tirikoti Family**, “Hosho + Ngoma Skills” via Andy Fowler / Mbira Magic — [mbira.online lesson](https://www.mbira.online/archive/tirikoti-family-hosho-and-ngoma-lessons): study lead, not yet transcribed. The YouTube description writes “ngoni” while `mbira.online` writes “ngoma”.

## Research notes

- [`docs/research/thomas-mapfumo-guitar-study.md`](docs/research/thomas-mapfumo-guitar-study.md) — Thomas Mapfumo and Blacks Unlimited guitar study
- [`docs/research/oliver-mtukudzi-guitar-study.md`](docs/research/oliver-mtukudzi-guitar-study.md) — Oliver Mtukudzi guitar study
- [`docs/research/mtukudzi-top-five-fit.md`](docs/research/mtukudzi-top-five-fit.md) — whether Mtukudzi's top songs fit the app's mbira pieces
- [`docs/research/mawungira-enharira.md`](docs/research/mawungira-enharira.md) — Mawungira Enharira mbira playing at the end of the 2007 video
- [`docs/ngoni-study-references.md`](docs/ngoni-study-references.md) — historical Playable Ngoni listening notes from the six-instrument builds (v5.4.0 and earlier)

## Project layout

- `src/instruments/` — Playable Mbira
- `src/lib/canvasShim.tsx` — lightweight `grok/canvas` compatibility layer
- `public/` — PWA manifest, service worker, real-photo icons, and CC0 samples
- `resources/` — 1024×1024 master icon and Android launcher assets generated from the mbira photograph (`resources/android-launcher/`)
- `scripts/make-icons.py` — regenerates web, favicon, and Android icons from `resources/mbira-icon-source.jpg`
- `scripts/apply-android-icons.py` — copies the committed launcher icons into the Capacitor `android/` project created in CI
- `scripts/androidStandaloneIdentity.mjs` — gives each versioned APK its own Android package id, launcher label, and provider authorities
- `docs/android-standalone-apks.md` — how side-by-side APKs work and how to download or rebuild them
- `.github/workflows/ci.yml` — build check on pushes and pull requests to `main`
- `.github/workflows/pages.yml` — manual GitHub Pages deploy
- `.github/workflows/android-apk.yml` — versioned Capacitor Android APK release
