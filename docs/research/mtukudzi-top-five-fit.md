# Oliver Mtukudzi: do his top five songs fit the mbira pieces in the app?
Study for Mbira-app, Dec 21, 2026 (late evening MT). Study only: no repo was changed, nothing was committed, and no guitar parts were written. Audio, scripts and the read-only app clone are private in (local working files)

## Short answer
**None of the five is a full match.** One is a **partial** match: **Dzoka Uyamwe**. It has the same 12/8 pulse feel and the same 48-pulse cycle as the mbira pieces, and its D-major notes fit the app's Dambatsoko or Mahororo tuning. Its chords are **D–G–A (I–IV–V)**, repeated four times, and no mbira progression in the app has that order. Todii, Into Yam', Mutserendende and Wasakara are **no match**. They are in straight 4/4 and repeat every 32 eighth-notes (Wasakara every 16), while every mbira piece in the app is a 48-pulse 12/8 cycle.

## 1. The five songs and where they come from
Source: **Spotify artist page for Oliver Mtukudzi, "Popular" list**, opened Dec 21, 2026 at about 10:58 PM MT (https://open.spotify.com/artist/0HC2dfJHpORLT21AxEiTXJ). The page showed 310,384 monthly listeners.

| # | Song | Spotify plays | Note |
|---|---|---|---|
| 1 | Todii | 9,562,518 | |
| 2 | Into Yam' (feat. Oliver Mtukudzi) | 7,406,003 | A **Ringo Madlingozi** song (album *Buyisa*, 2000) with Mtukudzi featured. It is on his Spotify list, so I kept it, but it isn't his own song. |
| 3 | Mutserendende | 3,961,257 | |
| 4 | Wasakara | 3,770,521 | |
| 5 | Dzoka Uyamwe | 3,432,056 | |

If you only count songs Mtukudzi leads, #5 would be Mukana (5,676,809 in an earlier cached copy of the page). I didn't analyse Mukana because Spotify's current top five includes Into Yam'. Viberate's 7-day Spotify chart (updated Dec 19, 2026) shows the same top four: Todii, Into Yam, Mutserendende, Wasakara.

**Recordings measured:** YouTube refused downloads ("Sign in to confirm you're not a bot"). Instead I used the full tracks from the Internet Archive collection "Oliver 'Tuku' Mtukudzi" (archive.org/details/Mtukudzi). Their lengths match the Spotify lengths to the second: Todii 413 s (6:53), Mutserendende 370 s (6:09), Wasakara 448 s (7:28), Dzoka Uyamwe 364 s (6:04). For Into Yam' I only had Apple's **30-second preview** of the *Buyisa* version (303 s full length), so its results are weaker.

## 2. What is in the app (read-only clone of rudemeanguy-pixel/Mbira-app at commit 59301e0, v5.2)
- **Mbira dzavadzimu (src/instruments/PlayableMbira.tsx):** 23 songs, all on a **48-pulse cycle of 4 × 12/8**, with 12 chords of 4 pulses each. Default tempo is 105 BPM, and one pulse lasts 60000/(BPM×2) ms, so 105 BPM means **210 pulses a minute**. The songs and their chord progressions (degrees, from SONG_CHORDS):
  - P1 [1,3,5, 1,3,6, 1,4,6, 2,4,6]: Nyamaropa, Karigamombe, Mahororo, Chaminuka ndi Mambo, Chipembere, Nhimutimu
  - P2: Chakwi, Mbavarira, Mbavarira (Māhealani)
  - P3: Taireva, Karimugomba, Shumba Yemukwasha, Guruswa
  - P4: Nhemamusasa, Nhemamusasa 2, Nhemamusasa 3
  - P5: Nyamamusango, Nhemamusasa Yepasi
  - P6: Bukatiende, Marenje/Nemakonde, Dande
  - P7: Bangiza
  - Raised P1 [2,3,5, 1,3,6, 1,4,6, 2,4,7]: Shumba
- **Tunings (TUNINGS):** Nyamaropa, Magaya, Dongonda, Saungweme, Nhemamusasa, Nyunganyunga, Taireva (Mixolydian, with a flat 7th); **Dambatsoko, Mahororo (Ionian, major, with a major 7th)**; Gandanga, Gandanga Māhealani, Nemakonde, Bass Nemakonde, Bangiza (Phrygian-like); Katsanzaira, Mazingizi, Chakwi (Dorian); Nyabango (Lydian). Any root can be chosen.
- **Matepe:** Siti, Msengu, Kuzanga, Marenje. All are "48-pulse (4 × 12/8)".
- **Njari:** Chemutengure paNjari, Nhemamusasa paNjari, Marenje. 48 pulses, 12/8.
- **Nyunga nyunga:** Chemutengure, Nhemamusasa, Chigwaya, Bhutsu Mutandarikwa. 48-step loops, 12/8 hosho.
- **Ngoni songs** are West African grooves, not Shona mbira pieces, so I left them out of the comparison.

## 3. Match test (set before scoring)
A Tuku song **matches** a mbira piece only if all four pass:
1. **Feel:** the song's pulse is grouped in threes (12/8), like the mbira. Straight 4/4 fails.
2. **Cycle:** the song's repeating cycle, counted in pulses (the fastest steady subdivision, the same level as the mbira pulse), is 48 or divides 48 cleanly (24, 12). It also has to be counted at the same pulse level.
3. **Chord order:** the song's chords, written as scale degrees, line up with the piece's 12-chord cycle at some rotation. Same chords in a different order don't count.
4. **Scale:** after transposing, the song's notes fit one of the app's tunings.

If the feel and cycle pass but the chords or scale don't, the verdict is **partial**. If the feel fails, the verdict is **no match**, whatever else lines up. The tempo change needed is reported either way.

How I measured: pulse from onset autocorrelation; feel from autocorrelation at 1.5 and 3 pulses (triple grouping) against 2 and 4 pulses (duple grouping); cycle from chroma self-similarity; chords from the bass line (35–200 Hz) and chroma, averaged over every repeat of the cycle; key and scale from chroma relative to each chord root; tuning offset from librosa's tuning estimate.

## 4. Measurements

| | Todii | Into Yam' (feat.) | Mutserendende | Wasakara | Dzoka Uyamwe |
|---|---|---|---|---|---|
| Pulse (fastest steady subdivision) | eighth, 0.3135 s ≈ 191/min | sixteenth, 0.192 s ≈ 312/min | eighth, 0.273 s ≈ 220/min | eighth, 0.279 s ≈ 215/min | 12/8 eighth, 0.325 s ≈ 185/min |
| Beat | quarter ≈ 96 BPM | quarter ≈ 78 BPM | quarter ≈ 110 BPM | quarter ≈ 108–109 BPM | dotted quarter ≈ 61–62 BPM |
| Feel | **4/4**: autocorr at 1.5 pulses +0.15, at 4 pulses +0.62 | **4/4** (preview): eighth level, but low-end hits fall on every 4th sixteenth | **4/4**: autocorr at 4 pulses +0.62 and 8 pulses +0.70, against 3 pulses +0.33 | **4/4**: beat tracker 108.8, low end on every 2nd pulse | **12/8**: autocorr at 1.5 pulses +0.51 and 3 pulses +0.58, against 4 pulses +0.44 and 8 pulses +0.26 |
| Cycle | **32 eighths** (4 bars, 10.0 s), similarity 0.89 | **32 sixteenths** = 2 bars (6.14 s), similarity 0.92, 3 repeats only | **32 eighths** (4 bars, 8.7 s), similarity 0.91 | **16 eighths** (2 bars, 4.46 s), similarity 0.91; also repeats at 48 eighths | **48 pulses** (15.6 s), similarity 0.85; also 24 (0.90) and 12 (0.84) |
| Key / scale | G major | E major (ChordU) | A major | D major (ChordU, Mazmazika); some out-of-key colour (G#, C) in the chroma | D major (C# present) |
| Chords in order | **G–C–G–D** (I–IV–I–V), one chord per bar | **E–A–B** (I–IV–V), about 3 + 1 + 4 beats | **A–(A/Bm)–D–E–E** (I–IV–V–V), about one per bar | two-bar loop, **not settled** (see below) | **D–G–A** (I–IV–V) every 12 pulses, 4 times per 48 |
| Tuning offset | +0.00 semitone | +0.03 | **+0.11** (about 11 cents sharp) | +0.02 | +0.05 |
| Cross-check | Lessons: G major, G–C–G–D "1-4-1-5… Chamutengure chord progression"; Chordify ~97 BPM. **Agrees.** | ChordU: E major, chords E A B C#m F#m, 150 BPM (probably counted at eighth level, about 2 × 78). **Key agrees; tempo count differs.** | Mazmazika (automatic): A major, ~110 BPM, main chords A, E6, D6, Dmaj7, Bm. ChordU: A E D Bm Em F#m. **Agrees on key, tempo and the A/D/E chords.** | ChordU: 108 BPM, chords D A G Bm B. **Tempo agrees; chord order not confirmed.** | ChordU: D G A F#m E, 183.55 BPM (pulse rate). Mazmazika: D major, 184 BPM. **Agrees.** |

Details per song:
- **Todii.** The cycle-averaged bass reads G (bar 1), C then G (bar 2), G (bar 3), then A/D (bar 4). The A in the bass is the fifth of D, and the chroma over that bar is D–A. Each chord is major, with F# (the major 7th of G) present. Tempo is steady all the way through. Confidence: high.
- **Into Yam'.** Only about 3 repeats of the cycle are in the preview, and the first one differs from the next two. In the two clean repeats the bass goes E (about 3 beats), A (about 1 beat), B (about 4 beats). Confidence: low to medium.
- **Mutserendende.** The bass reads A (bar 1), D (bar 2), E (bars 3–4). Bar 2's second half often has F# or B in the bass, which fits Bm (ChordU and Mazmazika both list Bm). The recording is about 11 cents sharp of A440. Confidence: medium to high.
- **Wasakara.** The harmony changes from section to section, and averaged bass and chroma disagree on the chord roots. The two-bar loop clearly repeats, but I **couldn't pin down its chord order**. Confidence in the feel and cycle: high. Confidence in the chords: low.
- **Dzoka Uyamwe.** In each 12-pulse phrase the bass holds D for about 6 pulses, then G for about 2–3, then A for about 3–4. F# often appears as a bass pickup into D. The same phrase repeats four times per 48 pulses. Early sections (before about 2:40) vary more. Confidence: high for feel and cycle, medium to high for the chords.

## 5. Scoring against the test

| Song | Feel (12/8) | Cycle 48 or divides 48 | Chord order lines up | Scale fits a tuning | Verdict |
|---|---|---|---|---|---|
| Todii | Fail (4/4) | Fail (32 eighths in 4/4) | Not reached. G–C–G–D is I–IV–I–V, four chords; mbira cycles have 12 | G major would fit Dambatsoko or Mahororo on G | **No match** |
| Into Yam' | Fail (4/4, preview) | Fail (2-bar loop) | Not reached | E major would fit the Ionian tunings | **No match** (low to medium confidence because only the preview was available) |
| Mutserendende | Fail (4/4) | Fail (32 eighths) | Not reached. A–D–E is I–IV–V | A major would fit the Ionian tunings; the track is ~11 cents sharp | **No match** |
| Wasakara | Fail (4/4) | Fail as a 12/8 count. Its 16 eighths divide 48 eighths, but those eighths are straight 4/4 subdivisions, and the mbira's 48 are triple | Unknown (chord order not settled) | Probably D major, which would fit Ionian | **No match** |
| Dzoka Uyamwe | **Pass** (12/8) | **Pass** (48 pulses) | **Fail.** D–G–A–D–G–A–D–G–A–D–G–A agrees with the best mbira rotation on only 6 of 12 chords. No app progression (P1–P7, Shumba, Njari Chemutengure) contains I–IV–V in a row, in any rotation | **Pass.** D major fits **Dambatsoko or Mahororo with root D** (Ionian). It does not fit Nyamaropa/Mixolydian, because of the major 7th C# | **Partial: closest to the mbira pieces in groove, not in harmony** |

Tempo for Dzoka Uyamwe: its pulse is about 185 a minute, and the mbira default of 105 BPM gives 210 pulses a minute. To lock together, either slow the mbira to about **92–93 BPM**, or speed Dzoka Uyamwe up by about 14%. Pulse by pulse they then line up, with four of the song's 12-pulse phrases against the mbira's four 12-pulse phrases.

Why the chords fail: every mbira phrase in the app moves in thirds or by a step through the cycle (for example 1–3–5, 1–4–6, 2–4–6). Dzoka Uyamwe moves I–IV–V, the cadential pattern. Even with the groove locked, the chords clash on about half the slots.

Side note, not a fit: guitar teachers describe Todii and Ndagarwa Nhaka as "1-4-1-5 or a Chamutengure chord progression". The app's Chemutengure (Njari and Nyunga nyunga) is still a 48-pulse 12/8 piece, and Todii is in 4/4 with a 32-eighth cycle. The shared chord idea doesn't make it fit the grid.

## 6. If Dzoka Uyamwe were used anyway (partial)
Nothing here has been built. If we want a Dzoka Uyamwe pairing, a guitar part would need to:
- Play in **12/8 at about 185 pulses a minute**, or follow the mbira at whatever tempo is chosen, with the dotted-quarter beat near 61–62 BPM.
- Use a **48-pulse cycle made of four 12-pulse phrases**, each going **D (about 6 pulses), G (about 2–3), A (about 3–4)**.
- Sit in **D major**, so the mbira would be on **Dambatsoko or Mahororo, root D**. On Nyamaropa the F natural would clash with the song's F#.
- Follow Tuku's acoustic approach from the earlier study: fingerpicked, with open strings and possibly a capo, a steady pedal tone on a high string, and melody lines standing in for chords.
- Accept that the mbira's chords won't agree with it. To avoid clashes, the mbira would have to be muted or swapped for something that follows D–G–A, or the guitar would have to play only on the slots that happen to agree. That would be a compromise, not a match.

The earlier study found no source for the actual Dzoka Uyamwe guitar notes (Mono Mukundu's lead-melody analysis video couldn't be downloaded tonight), so I haven't written any notes.

## 7. What couldn't be determined
- Into Yam': only a 30-second preview was available, so its feel, cycle and chords rest on about three repeats.
- Wasakara: the chord order.
- Exact guitar notes for any of the five. YouTube lessons and transcripts were blocked tonight, and I found no published tabs for these five.
- Whether sections outside the main groove (intros, solos, endings) change key or cycle. I checked the cycle across the whole track for drift and section changes, but didn't transcribe each section.
- Whether we want Mukana checked as the fifth "own" song.
