# Thomas Mapfumo & The Blacks Unlimited: Chimurenga Guitar Lines and the Mbira-to-Guitar Translation

*Study notes for Mbira-app. Prepared Dec 21, 2026 (MT). Research only. No code or repos were changed.*

> **How to read the evidence.** Each claim is tagged with where it comes from:
> - **[source]**: a named written source, linked at the bottom.
> - **[lesson]**: something a teacher says in a lesson video. I transcribed the lesson audio with Whisper, so names can be garbled, and I never saw the fretboard demonstrations.
> - **[audio analysis]**: my own measurements on the recordings (tempo and pulse from onset autocorrelation, cycle length from chroma self-similarity, key from chroma profiles, chord and bass labels from template matching on cycle-averaged chroma). These are estimates, not transcriptions, and they can't separate Guitar 1 from Guitar 2.
> - **[inference]**: my musical interpretation.
>
> I found **no published note-for-note tablature** for any Mapfumo guitar part, so **this document contains no tabs**. Anything presented as tab elsewhere should be treated as unverified.

---

## 1. The search: "mare hare hwa thomas mapfumo" = **Marehwarehwa**

- The words run together as **"Marehwarehwa"**. It's a real Mapfumo & Blacks Unlimited song. The studio version is on the **1994 album *Chimurenga Varieties***, which was "never released outside Zimbabwe". The uploader credits **Ashton "Sugar" Chiweshe and Joshua Hlomayi Dube on guitars**. [source: YouTube upload description, Zvabaz]
- There's also a **1994 live Harare performance televised by ZBC**, about 24 minutes long. [source: WorldSrv upload] The song is also on ***Live at El Rey* (1999)**. [source: Pandora]
- ZimbaMusic lists a "Marehwarehwa 1999" and tags it "Sungura". That genre tag looks wrong: Pandora's Music Genome tags describe "an African **12/8** rhythmic feel", "major key tonality", "vocal call and response" and "Zimbabwean roots". [source]
- Viewers on a 2012 blog argue about who played guitar on the 1994 live *Marehwarehwa* (Jonah, Joshua Dube or Ashton Chiweshe). Nobody settles it, so I'm not naming the live guitarists. [source: Intimate Moments blog comments]
- I couldn't find a reliable lyric sheet or translation, and automatic transcription of the sung Shona failed. **The meaning of the title is unverified.**

### Marehwarehwa: track breakdown [audio analysis unless tagged]

| | Studio (1994, *Chimurenga Varieties*) | Live (1994, ZBC, Harare) |
|---|---|---|
| Mbira pulse (the fastest even subdivision) | ≈ 355 pulses/min (0.169 s) | ≈ 376 pulses/min (0.159 s) |
| Beat in 3s (dotted quarter, "122 bpm") | ≈ 118 bpm | ≈ 125 bpm |
| Cycle | **48 pulses ≈ 8.1 s**. Self-similarity peaks at 48 pulses (0.91), clearly above 12 (0.80) and 24 (0.75) | **48 pulses ≈ 7.7 s** (similarity 0.86) |
| Feel | Compound, 12/8. Pandora: "African 12/8 rhythmic feel" [source] | same |
| Key | **D major family** (key-profile match: D major 0.83). An automatic chord site lists **A, F#m, Bm, G, D**, standard tuning, no capo [source: ChordU] | F# minor / A major area, same pitch collection |
| Tuning offset | +0.31 semitone (likely tape or transfer speed) | +0.15 |

- **Harmony [audio analysis + inference]:** The cycle-averaged harmony moves through the **Bm – D – F#m – A – (G)** area, with a **D pedal in the bass** for long stretches and C / C# passing notes. In D that reads as **vi – I – iii – V – (IV)**. The G major colour shows up early in each cycle in the studio version. Treat the chord order as approximate: overlapping guitar parts blur the automatic labels, and the cycle's starting point is arbitrary (mbira cycles have no fixed "1"; see Tinotenda).
- **Arrangement from energy over time [audio analysis]:** Each cycle is about 8.1 s. A sparse intro lasts about 1 cycle. The bass enters at about 0:08. The full band is in by about 0:24. The top end (above 4 kHz) gets brighter around 1:00–1:10 and again around 2:00. There's a slightly thinner passage around 3:06–3:30, then the brightest, fullest passage at 3:38–4:10, a thinner outro from 4:11, and the end at about 5:00.
- **Guitars:** The two credited guitarists are Dube and Ashton "Sugar" Chiweshe. Both are core mbira-guitar players: Dube co-wrote *Ngoma Yarira* (see §2), and Ashton was recruited by Sithole in 1979–81. [source: Lion Songs notes; Wikipedia/Sithole] No source I found says which of them plays the kushaura-type line and which plays the kutsinhira-type line on this track. [inference] By the Brown model (§3), expect one guitar on a repeating muted, disjunct mbira-like pattern and the other on a contrasting, more lyrical line, both locked to the same 48-pulse cycle.
- **Listen:** studio https://www.youtube.com/watch?v=cv69HX8481E · live 1994 https://www.youtube.com/watch?v=WocxTw8lhIo

---

## 2. Where the mbira-guitar style came from, and who played it

- **First transfers (c. 1972–74).** In the Hallelujah Chicken Run Band at the Mhangura mine, "Elisha Josam etched out **Dube's chord progression** on guitar, and Robert Nkati followed the harmony on bass while **Dube moved to a staccato lead guitar line**. On drums, Thomas took up the **hosho rhythm on hi-hat**…" That became *Ngoma Yarira*, Mapfumo's first mbira adaptation. [source: Afroarchive, quoting Banning Eyre / Turino interview] *Ngoma Yarira* is based on the traditional ***Karigamombe***. [source: Wikipedia, Jonah Sithole]
- **Parallel pioneers.** The Limpopo Jazz Band's *Ndozvireva* (1974, with Jonah Sithole) adapts the mbira song *Taisireva*, and M.D. Success's *Kumatongo* adapts *Kuzanga*. So Sithole didn't introduce Mapfumo to the style, but he "did take the mbira inspired guitar of Chimurenga music to a higher level". [source: ZimLegends; Wikipedia/Sithole] Mono Mukundu notes that people still argue over whether "Jonah Sithole" or "Pickett Chiyangwa" started it. [lesson]
- **Joshua Hlomayi Dube (d. 2002).** Co-wrote *Ngoma Yarira* with Mapfumo in 1972. He was Sithole's cousin, and together they "defined the distinct mbira on guitar". He worked with Mapfumo on and off until a 2001 US tour. [source: Intimate Moments blog; Lion Songs notes]
- **Jonah Sithole (1952–1997).** Came from a **Congolese rumba** background and admired Franco. He was with the Blacks Unlimited in 1978–81 and 1985–89, and again in 1995–97. He played on *Pfumvu Paruzevha, Kuyaura, Shumba, Chitima Cherusununguko, Bhutsu Mutandarika, Chauya Chiruzevha, Dangurangu, Chipatapata*, and later *Kariba, Ngoma Yekwedu*. His style is described as "the art of **combining three- and four-beat rhythms** in lyrical, flowing melodic lines", and he built guitar melodies **from the mbira or the vocal** rather than just accompanying. His sound matured once **real mbiras** joined the band (from the mid-1980s; *Zimbabwe-Mozambique* 1987, *Varombo Kuvarombo / Corruption* 1989). [source: Wikipedia/Sithole; ZimLegends]
- **Leonard "Pickett" Chiyangwa.** Lead guitar on the Acid Band's *Pfumvu Pa Ruzevha* and *Pamuromo Chete* (1977). He was kept when Mapfumo re-formed the band with Sithole in 1978, then dismissed as the repertoire moved further toward mbira. He was back alongside Sithole on *Shumba* (1981). [source: Lion Songs notes; Wikipedia/Sithole]
- **Ashton "Sugar" Chiweshe.** A young guitar prodigy recruited while Mapfumo was jailed, around 1979–81. He's on guitar on *Marehwarehwa* (1994) and in the live *Hwahwa* instrumental. [source: Wikipedia/Sithole; upload descriptions]
- **Later guitarists.** Ephraim Karimaura (lead, *Magariro*, 1993), Zivai Guveya (lead, *Marima Nzara*, 2001), and Gilbert Zvamaida (multiple leads, *Ndangariro*, 2010). Banning Eyre himself played rhythm guitar on *Ndangariro*. The 2018 homecoming line-up listed Gilbert Zvamaida and Zivai Guvheya as **lead guitar**, Banning Eyre on guitar, three mbira players, bass and drums. [source: Lion Songs notes; Nehanda Radio]
- **Two phases (Brown 1994).** From 1976 to 1980 the songs were "mbira-inspired protest songs, but they are not actual mbira dza vadzimu songs". The late-1980s revival "emphasiz[ed] the re-orchestration of mbira and other traditional songs for guitars", such as *Chitima Nditakure*. [source: Brown]

---

## 3. How the mbira maps onto the band

**The mbira template [source: Brown 1994; Tinotenda; survey text]:**
- "Most mbira songs consist of a **48-beat cycle divided into four phrases of twelve beats each**", transcribed as four bars of 12/8.
- "The first part, **kushaura** ('to start'), contains the main melody… the second part, **kutsinhira** ('to follow'), consists of interlocking melodies that provide rhythmic and melodic contrast."
- The cycle "accommodates both duple and triple meter"; in Brown's *Nhemamusasa* example the kushaura is in triple meter and the kutsinhira in duple.
- Each harmonic segment is "primarily a pair of notes, a **fifth** apart… and a less prominent subsidiary note which is the **third**" (Tracey, quoted by Brown).
- The mbira is played with **both thumbs and the right index finger**. [source: survey text]
- A cycle can start on any pulse. [source: Tinotenda]

**The band mapping [source: Brown 1994, on *Pfumvu Pa Ruzevha*]:**
- "The song opens with a **disjunct mbira-like melodic pattern**… which continues without variation throughout the song. This **rhythm guitar pattern is played with muted strings, imitating the tone quality of the mbira**."
- The pattern has two phrases "nearly the same except for one or two notes", which set up call and response.
- "The **lead guitar** then enters playing a **contrasting rhythmic pattern** so that an effect similar to that of **two mbira playing kushaura and kutsinhira** is created. At times the lead guitar joins the rhythm guitar playing muted parts."
- "The electric bass plays a pattern containing six quarter notes per measure that seem to group themselves into **three groups of two** beats each." Brown transcribes the song in **6/4** "to capture the metrical ambiguity".
- Drums imitate the hosho: the bass drum plays even duple beats and the cymbals play triplets. In the related *Torai Kapadza*, the bass drum puts **four beats per phrase (16 per cycle)** against the triple melody. [source: Brown]

**Summary of the mapping [inference built on the sources above]:**

| Mbira ensemble | Blacks Unlimited |
|---|---|
| Kushaura mbira (main melody) | One electric guitar (often the "lead"), plus the singer's vocal line, which Sithole drew melodies from |
| Kutsinhira mbira (interlocking, bass-heavier) | Second electric guitar (often the muted "rhythm" part) plus bass |
| Left-hand bass keys of the mbira | Bass guitar ostinato (duple groupings inside the triple feel) |
| Hosho | Hi-hat / cymbals, plus real hosho from the 1980s |
| Mbira buzz (bottle caps / shells) | Palm-muted, short, slightly deadened guitar notes |
| 48-pulse cycle, 4 × 12 | Same cycle kept by the guitars and bass (confirmed in the audio analysis, §5) |

Which guitar is "lead" and which is "rhythm" varies by era and lineup. What matters is that **two guitars interlock like two mbiras**. [inference]

**Cycle check [audio analysis]:** On *Marehwarehwa* (studio and live), *Nyoka Musango* (studio and live), *Hwahwa*, *Shumba* and *Mahororo*, the harmony repeats most strongly every **48 pulses**. *Pfumvu Paruzevha* repeats every 24 pulses (and so also every 48). *Corruption* repeats every 32 pulses. *Bhutsu Mutandarika* is built on a 16-pulse loop (its detected pulse may be an eighth-note subdivision, so read its tempo with caution). So the 48-pulse mbira cycle really is the default skeleton of the core mbira-style tracks, but not every Mapfumo song uses it.

**Mbira "modes" and chord progressions.** Mbira scholars call the standard harmonic sequences "modes" (Mono names the Chamutengure, Nhemamusasa and Chigwaya modes). Guitarists call them chord progressions. [lesson: Mono, *Nhemamusasa Chord Progression*] Sungura's main progression is "1-4-1-5", and a Zimbabwe Guitar lesson calls G–C–G–D a "Chamutengure chord progression" (via the Tuku study). [lesson] Andy Fowler (Mbira.Online) counts **seven main "master progressions"**, covering about 70% of traditional mbira songs, plus half-progressions and "raised" progressions. [source] I couldn't verify the exact chord content of each classic tune (*Nyamaropa, Karigamombe, Mahororo, Taireva, Marenje*) from a written source in this pass, so I haven't listed them.

---

## 4. Tone, tuning, gear and right-hand technique

- **Muting is the core tone.** "Mapfumo's guitarists (notably **Pickitt, the rhythm guitarist**) play **double notes in fourths** while **deadening the strings at the bridge with the flesh of the palm**, rather like country players do, or like the picked guitar in reggae that outlines the bass playing in a higher octave." [source: *African Guitar*, 12T, Apr 1985, via muzines] Brown and the survey text agree that muted strings imitate the mbira's tone. [source]
- **Mono Mukundu's palm-mute instruction [lesson, chimurenga tutorial Part 1]:** "one basic principle is to **mute your strings, especially when the vocalist is singing**". Put the palm close to the bridge; the closer it is to the fretboard, the more muted the sound.
- **Intervals [lesson, Mono Parts 1–2]:** "The main intervals that we use are the **fifths**… and the **fourths**." He teaches in **G**, on a **1-4-1-5** structure (G–C–G–D), and says "you need to think **rhythmically and melodically**". Part 1's example is in **6/8**. He notes that open strings are "normally not used in [mbira] guitar, it's usually used in Sungura", though he brings them in himself.
- **Scale [lesson, Mono]:** He rejects the idea that African music uses only the pentatonic: "We have all the eight notes of the major scale in our music."
- **Percussive attack [source: Britannica]:** "Now played with a **percussive technique**, the guitars were made to imitate the rippling, interlocking melodies of the mbira." The drum kit evokes dancers' stamping, and the cymbals copy the hosho.
- **Staccato [source: Afroarchive/Eyre]:** Dube's early mbira-lead is described as a "**staccato** lead guitar line".
- **Fingers or pick?** Brown notes that the thumb-and-forefinger motion of mbira playing resembles guitar fingerpicking. [source: Brown] The 1985 article's comparison with "picked guitar in reggae" suggests a pick was also in use. I found **no source that states definitively** whether Sithole, Dube or Chiweshe used fingers or a pick, and the 1994 live video frames are too blurred to tell. **Don't assume either one.**
- **Tuning:** Every chord source I found specifies **standard tuning (EADGBE), no capo**, including ChordU for *Marehwarehwa* and Chiwoniso's *Nhemamusasa*. [source: automatic chord sites] I found **no evidence of alternate tunings** for the Blacks Unlimited. Measured pitch offsets on the recordings range from −0.44 to +0.31 semitone, which is consistent with tape or transfer speed rather than retuning. [audio analysis]
- **Gear:** I found **no verified source** for the specific guitars, amps or effects used by the Blacks Unlimited guitarists. I won't guess at Fender or Roland models. What's safe to say from the sources: clean-to-lightly driven tones where each interlocking line stays distinct (Melodigging's production notes), and the muted, short attack described above.

---

## 5. Song breakdowns

All tempos, keys and cycle lengths below are **[audio analysis]** estimates unless tagged otherwise. "Pulse" means the fastest even subdivision, which corresponds to the mbira pulse. Key names come from chroma key-profile matching, which often can't tell a major key from its relative minor.

| Track (recording analysed) | Pulse / min | Dotted-quarter bpm | Cycle | Key estimate | Guitarists / notes [source] |
|---|---|---|---|---|---|
| **Marehwarehwa**, studio 1994 | ≈355 | ≈118 (ChordU: 122) | 48 pulses, 8.1 s | D major family; chords A F#m Bm G D [ChordU] | Ashton "Sugar" Chiweshe & Joshua Dube [upload] |
| **Marehwarehwa**, live 1994 | ≈376 | ≈125 | 48 pulses, 7.7 s | F#m / A | disputed in fan comments |
| **Nyoka Musango**, studio 1983 | ≈417 | ≈139 | 48 pulses, 6.9 s | E minor | "Joshua Dube and Emmanuel Jera deliver the **tangling guitars**, with Washington Kavhai on bass" [Lion Songs notes] |
| **Nyoka Musango**, live 2020 | ≈379 | ≈126 | 48 pulses, 7.6 s | C#m / F#m area | later lineup |
| **Hwahwa**, live instrumental | ≈392 | ≈131 | 48 pulses, 7.3 s | E major / G#m | Ashton "Sugar" on guitar [upload title] |
| **Shumba / Gwindingwi Rine Shumba**, 1981 | ≈395 | ≈132 | 48 pulses, 7.3 s | B minor area (recording −0.43 semitone) | "guitarists here are **Jonah Sithole and Leonard 'Picket' Chiyangwa**, picking at their furious best" [Lion Songs notes] |
| **Pfumvu Paruzevha** | ≈367 | ≈122 | 24-pulse repeat (0.94), also 48 | C# minor / A | Leonard Chiyangwa lead (Acid Band, 1977) [Lion Songs notes]; Brown's analysis in §3 |
| **Corruption**, 1989 | ≈356 | ≈119 | **32-pulse** repeat (0.93) | A major | Sithole's mature period; real mbiras in the band [Wikipedia/Sithole] |
| **Bhutsu Mutandarika**, original | (pulse ≈249?) | — | **16-pulse** loop (0.92) | B minor area | "brisk guitar work from Jonah Sithole" [Lion Songs notes] |
| **Mahororo** (mbira standard title) | ≈374 | ≈125 | 48 pulses, 7.7 s | E major / G#m | — |

### Nyoka Musango (1983)
- A 1983 "adaptation of a hunting song" that uses "snakes in the forest" to refer to post-war dissidents. Eyre calls it "one of Mapfumo's most resonant dance songs". [source: Lion Songs notes]
- Fastest of the set: pulse about 417/min, about 139 bpm in dotted quarters, strict 48-pulse cycle. [audio analysis]
- Harmony moves through **Em – Am – C – D**, with bass on E, C, D, A and G. [audio analysis, approximate]
- The two guitars are described as "**tangling**", which fits the interlocking kushaura/kutsinhira model. [source + inference]
- Practice material: "basic guitar lines" https://www.youtube.com/watch?v=l7NL4nqlTLs (the player says it's "my own way not exactly"), and "Gitare Nyoka Musango" https://www.youtube.com/watch?v=FWdT_CG9JyQ. I couldn't verify either one's accuracy.

### Shumba (1981)
- An "mbira adaptation" and "a fine example of the mbira guitar sound that was becoming a staple". The lion stands for the spirit-guided guerrilla fighters. [source: Lion Songs notes]
- 48-pulse cycle, about 132 bpm in dotted quarters. [audio analysis]
- Listen: https://www.youtube.com/watch?v=kvdB6mzGcNA

### Pfumvu Paruzevha (1976–77)
- The best **documented** example of the two-guitar mbira texture. See the Brown quotes in §3: muted, disjunct rhythm-guitar ostinato; lead guitar entering with a contrasting rhythm; bass in duple groupings; 6/4 transcription. [source: Brown]
- Eyre calls it a "brooding adaptation of an mbira song", though Brown says the early songs are mbira-inspired rather than actual mbira tunes. [source]
- Mugove wekwa Chigwedere demonstrates the mbira version: https://www.youtube.com/watch?v=jng5pjUB-go

### Bhutsu Mutandarika (1978)
- An older song about the uniform boots mine workers had to wear. "Brisk guitar work from Jonah Sithole." [source: Lion Songs notes]
- The harmony repeats on a short **16-pulse** loop rather than 48. [audio analysis] [inference] It sits closer to the driving, song-form side of the repertoire than to the long mbira-cycle trance.

### Corruption (1989)
- Written after the Willowgate scandal. It was "the start of Mapfumo's public shift" to criticising the government. [source: Lion Songs notes]
- Repeats every **32 pulses**, in A major. [audio analysis] This is the era of real mbiras in the band and Sithole's mature mbira-guitar. [source]

### Hwahwa (live instrumental)
- E major / G# minor area, 48-pulse cycle, about 131 bpm in dotted quarters, with Ashton "Sugar" on guitar. [audio analysis; upload title]
- Listen: https://www.youtube.com/watch?v=uidfXAUo5f4

---

## 6. Mapfumo vs. Oliver Mtukudzi

(Tuku details are from the companion notes, `oliver-mtukudzi-guitar-study.md`.)

| | **Mapfumo / Blacks Unlimited** | **Mtukudzi / Tuku music** |
|---|---|---|
| Centre of the guitar sound | **Two interlocking electric guitars** acting like two mbiras (kushaura/kutsinhira) [Brown] | **Tuku himself on acoustic rhythm guitar**, with two electric guitars weaving leads around him [Mono; Encyclopedia.com] |
| Tone | **Palm-muted**, short, mbira-like; fourths and fifths [muzines; Mono] | **Ringing open strings** in open position; capo used to keep open shapes in other keys [Mono; Zimbabwe Guitar] |
| Material | Direct mbira adaptations and mbira-inspired cycles; 48-pulse cycles confirmed on the core tracks [audio analysis] | Blends katekwe/dandanda drumming, jit/tsotsa, mbaqanga, soul and reggae; melodic "chord-as-melody" figures [Kyker; Modern Drummer; Mono] |
| Lyrics | Political and social "struggle" (chimurenga) [Britannica] | Family, morality, advice |
| Harmony | Mbira harmonic segments (fifth plus third), progressions guitarists call mbira "modes" | Often 1-4-1-5 (Chamutengure-type), coloured chord voicings |

Both share the mbira 12-pulse phrase, 3-against-2 interplay, and guitar lines that follow mbira logic instead of Western strumming.

---

## 7. Takeaways for playing, and for Mbira-app

1. **Build parts on the 48-pulse cycle.** Use four 12-pulse phrases, with the hosho/hi-hat triplet pulse as the clock. My measurements confirm 48-pulse repetition on *Marehwarehwa, Nyoka Musango, Shumba, Hwahwa* and *Mahororo*. Let a cycle start on any pulse.
2. **Two guitar voices, not chords.** Voice 1 is a repeating, disjunct, muted mbira-pattern ostinato. Voice 2 is a contrasting line that interlocks with it and leaves gaps. Together they should sound like kushaura plus kutsinhira. [Brown]
3. **Mute by default.** Palm near the bridge, more muted under the vocal, with short staccato notes. In synthesis that means a short decay, a damped attack and a little buzz, closer to a plucked mbira key than a ringing electric. [Mono; Brown; Afroarchive]
4. **Think in fourths and fifths.** Use double-stops in fourths and fifth-based shapes rather than full strummed triads. [muzines; Mono]
5. **Bass in duple groupings.** Put three groups of two against the triple melody, and give the kick a duple four-per-phrase against the triplets. [Brown]
6. **Standard tuning.** Don't model alternate tunings without evidence. Tune the guitars to the mbira's pitch if you combine them. [ChordU; Melodigging]
7. **Offer a "Chimurenga electric" voice next to the mbira voices.** One option is two synthesised guitar parts that follow the app's kushaura and kutsinhira patterns, with a mute/decay control and a bass ostinato, all on the same 48-pulse loop. Offer a "Tuku acoustic" voice as the ringing, open-string contrast.
8. **Learn from the mbira side.** Practising the source mbira tunes (for example *Karigamombe*, the source of *Ngoma Yarira*, or the *Pfumvu* mbira demonstration) makes the guitar parts make sense.

**Gaps:** no verified tabs; right-hand fingers vs pick is undocumented; gear is undocumented; the meaning of *Marehwarehwa* is unverified; which guitar plays which role on each track isn't documented. The best next steps are watching the Mono Mukundu chimurenga tutorials and the Zimbabwe Guitar lessons, and Brown's and Eyre's transcriptions in print (*Lion Songs*, Duke University Press).

---

## Sources
- Ernest D. Brown (1994), "The Guitar and the mbira", *The World of Music* 36(2): https://www.zambiancu.org/1zRead/BrownE-MbiraAndGuitar.pdf
- Banning Eyre, *Lion Songs* track notes: http://www.banningeyre.com/lion-songs-track-notes · book: https://www.dukeupress.edu/Lion-Songs
- Jonah Sithole, Wikipedia: https://en.wikipedia.org/wiki/Jonah_Sithole
- ZimLegends, "Jonah Sithole – The Genius Instrumentalist": https://www.1zimlegends.com/2022/11/29/jonah-sithole-the-genius-instrumentalist-who-spoke-through-his-guitar/
- Intimate Moments with Zim Musicians, "Joshua Hlomayi Dube – Mapfumo's forgotten guitarist": http://intimatemomentswithzimmusicians.blogspot.com/2012/01/joshua-hlomayi-dube-mapfumos-forgotten.html
- Afroarchive, "Thomas Mapfumo's Lion Songs": https://afroarchive.substack.com/p/thomas-mapfumos-lion-songs-chimurenga
- Thomas Mapfumo, Wikipedia: https://en.wikipedia.org/wiki/Thomas_Mapfumo
- Britannica, "Chimurenga": https://www.britannica.com/art/chimurenga
- "African Guitar" (12T, April 1985), Zimbabwe section: https://www.muzines.co.uk/articles/african-guitar/11718
- Survey of World Music, ch. 19 Zimbabwe: https://opencontent.ccbcmd.edu/surveyofworldmusic/chapter/zimbabwean-chimurenga/
- Tinotenda, "Aspects of mbira": https://tinotenda.org/wp/2017/10/01/aspects-of-mbira/
- Mbira.Online (Andy Fowler), "Mbira Chord Progressions": https://www.mbira.online/archive/mbira-chord-progressions
- Melodigging, Chimurenga genre notes: https://www.melodigging.com/genre/chimurenga
- Nehanda Radio, 2018 homecoming line-up: https://nehandaradio.com/2018/04/26/mapfumos-team-for-homecoming-bira/
- ZimbaMusic, Marehwarehwa: https://zimbamusic.co.zw/thomas-mapfumo-marehwarehwa/
- Pandora, Marehwarehwa (Live at El Rey): https://www.pandora.com/artist/thomas-mapfumo/live-at-el-rey/marehwarehwa/TRk7bvtgjrjPm3K
- ChordU, Marehwarehwa chords (automatic): https://chordu.com/chords-tabs-thomas-mapfumo-marehwarehwa-id_cv69HX8481E
- Dave Flynn, *Chimurenga* homage for guitar quartet (notes on muting): https://www.daveflynn.com/work/chimurenga/

**Lessons and recordings (YouTube):**
- Clive Mono Mukundu, Chimurenga Mbira guitar tutorial Part 1: https://www.youtube.com/watch?v=3f9pPstvlDM · Part 2: https://www.youtube.com/watch?v=TOrxGEiyUr4
- Clive Mono Mukundu, Nhemamusasa Chord Progression: https://www.youtube.com/watch?v=jT3XNnvhzh8
- Zimbabwe Guitar, "How to play Thomas Mapfumo – Chigwaya" (the teacher says Chigwaya is a mbira standard, not a Mapfumo song): https://www.youtube.com/watch?v=_0WcoMgp7Bg
- Marehwarehwa studio 1994: https://www.youtube.com/watch?v=cv69HX8481E · live 1994: https://www.youtube.com/watch?v=WocxTw8lhIo
- Nyoka Musango studio: https://www.youtube.com/watch?v=y6xYxWW8rnw · live 2020: https://www.youtube.com/watch?v=2CYQf0t3mWU
- Hwahwa live instrumental: https://www.youtube.com/watch?v=uidfXAUo5f4
- Gwindingwi Rine Shumba: https://www.youtube.com/watch?v=kvdB6mzGcNA
- Butsu Mutandarika original: https://www.youtube.com/watch?v=W_bm-bZsAjA
- Corruption: https://www.youtube.com/watch?v=LD9sNKTLVR8 · Pfumvu Paruzevha: https://www.youtube.com/watch?v=faihQqkC24g · Mahororo: https://www.youtube.com/watch?v=SxTaK3gpvf4

*Working files (audio, analysis scripts, lesson transcripts): (local working files).*


---

## 8. Deep Dive: *Marehwarehwa* — Mbira, Both Guitars, Bass, Hosho/Drums, Form & Interlock (Updated Dec 21, 2026, MT)


### 8.1 Is an actual mbira audible? (Studio 1994 vs Live 1994 vs *Live at El Rey*)

- **1994 Studio (*Chimurenga Varieties*, `cv69HX8481E.wav`, 5:10) — YES, HIGH CONFIDENCE [audio analysis]:**
  - The track opens with **solo acoustic mbira** from `0:00` to `0:07.6` (`pan ≈ +0.18`, slightly right of center) before bass, drums, and guitars enter.
  - **Acoustic proof it is a real gourd-resonated (*deze*) mbira and not a guitar:**
    1. Nearly pure fundamentals (`H1` sits **35–45 dB above `H2`**, characteristic of a *deze* Helmholtz resonator boosting 350–950 Hz fundamentals while suppressing upper harmonics).
    2. **Non-equal-temperament key tuning** that is physically impossible on a fretted guitar: relative to `A4 = 446.8 Hz` (+23c tape/transfer offset), the intro inventory measures `F#4 = 379.4 Hz (+20c)`, `G#4 = 419.0 Hz (-8c)`, `A4 = 446.8 Hz (+3c)`, `B4 = 503.9 Hz (+11c)`, `C#5 = 571.3 Hz (+29c)`, **`D5 = 613.8–615.2 Hz (+53 to +57c!)`**, `E5 = 672.4 Hz (+11c)`, `F#5 = 747.1 Hz (-7c)`, and **`A5 = 917.0 Hz (+48c!)`**. By contrast, both electric guitars in the exact same recording play equal-tempered **`D5 = 597.7 Hz (+7c)`**.
  - Tracking the unmistakable `614 Hz` mbira signature across all 36 cycles shows the mbira continues in the center-right through `0:07.6–2:27` (prominent in intro, C00–C01, and choruses C05–C08 & C13–C16), then drops out (`-36 dB`) during the guitar solo/breakdown (`2:27–3:38`) and outro jam (`4:10–5:08`).
- **1994 Live (ZBC Harare, `WocxTw8lhIo.wav` + `live_WocxTw8lhIo.mp4`, 24:26) — YES, VISUALLY CONFIRMED [video]:**
  - Video inspection (`frames/live_stage_grid.jpg`, row 4 col 4) shows **three seated mbira players holding large calabash *deze* resonators** miked on stage alongside the congas/ngoma, drum kit, bass, electric guitars, horns, and three backing vocalists.
  - Because the ZBC broadcast audio is effectively mono (`stereo corr = 0.9968`), stereo separation of the live guitars/mbiras is not possible; the pitch collection matches studio (`A3–A5` in D/A major family) at a faster tempo (**`7.68 s/cycle`**, `160.0 ms/pulse`, **`125.0 bpm`** dotted-quarter).
- **1995/1999 *Live at El Rey* (Track 1, 7:50) — YES [source: AllMusic review by Tom Chandler]:**
  - Recorded on Mapfumo's 1995 "unplugged" U.S. tour for **two mbiras (Ngoni Makombe & Bezil Makombe), bass (Allan Amitayi Mwale), and drums (Sam Mukanga)** with **no electric guitars**, confirming directly from a published source that *Marehwarehwa* is fundamentally a two-mbira composition that stands on its own without guitars. *(Audio not downloaded/analyzed due to YouTube sign-in wall.)*

### 8.2 Traditional mbira origin?

- **No published written source** links *Marehwarehwa* to a specific named traditional Shona mbira piece. We therefore **do not** assign one.
- **Harmonic family [audio analysis + inference]:** Its measured 48-pulse, 4×12-pulse progression (**`A–F#m–A | D–Bm | Bm–G/G#–Bm | D–F#m–A`**, or rotated to start on D: **`I–vi | vi–IV–vi | I–iii–V | V–iii–V`**) sits squarely in the traditional Shona **Nyamaropa / Nhemamusasa** 4-phrase harmonic family.

### 8.3 Studio 1994 Form & Natural Accelerando (36 Tracked Cycles)

Tracking every cycle individually via 12-bin chroma cross-correlation (84–91% cycle-to-cycle similarity) reveals an **8% live-band accelerando** from `8.38 s/cycle` (`114.6 bpm`) at `0:08` to `7.75 s/cycle` (`123.9 bpm`) at `4:41`:

| Section | Cycles | Time | Instrumentation & Stereo Profile |
|---|---|---|---|
| **Solo Intro** | — | `0:00–0:07.6` | **Solo acoustic mbira** (`pan +0.18`, slightly rubato before band locks) |
| **Band Entry (Inst.)** | C00–C01 | `0:07.6–0:24.3` | Bass + drums/hosho + **mbira** (`Mb614 = -30.7 dB`) + **Guitar 1 Right** (`-23.3 dB`) |
| **Verse 1** | C02–C04 | `0:24.3–0:49.3` | Lead vocal (Center `-22.1 dB`) + Guitar 1 Right + mbira |
| **Chorus 1** | C05–C08 | `0:49.3–1:22.1` | Backing vocals + mbira (`-28.5 dB`) & guitar (`Gt598 = -25.1 dB`) swell |
| **Verse 2** | C09–C12 | `1:22.1–1:54.6` | Lead vocal + Guitar 1 Right (`-20.5 dB`) + mbira |
| **Chorus 2** | C13–C16 | `1:54.6–2:27.0` | Full vocal call-and-response + mbira + guitars |
| **Transition** | C17–C20 | `2:27.0–2:59.1` | **Mbira drops out** (`-36 dB`); Guitar 1 Right + bass + drums carry groove |
| **Guitar Solo Break** | C21–C25 | `2:59.1–3:38.3` | **Vocals drop out; Guitar 2 Left jumps +6.5 dB** (`-23.7 dB`) interlocking with Guitar 1 Right |
| **Chorus 3** | C26–C29 | `3:38.3–4:10.0` | Final vocal call-and-response |
| **Outro Jam & Fade** | C30–C35 | `4:10.0–5:08` | Instrumental dual-guitar interlock (Left `-25.2 dB`, Right `-21.1 dB`) fading out `4:57–5:08` |

### 8.4 Cycle-Warped 48-Pulse Layer Breakdown & Confidence Levels

Each cycle was individually warped to 48 pulses and median-stacked across vocal-free/locked cycles using DUET-style stereo azimuth masks (`Left: pan < -0.25`, `Center: |pan| < 0.20`, `Right: pan > +0.25`) and harmonic-comb bass tracking (to reject ~65 Hz kick drum thumps). **Confidence is reported honestly per line — this is a harmonic/melodic skeleton, not a note-for-note tab.**

1. **Mbira (Solo Intro `0:00–0:07.6` & Band Entry C00–C01) — HIGH confidence on solo intro pitch sequence; MEDIUM in full mix:**
   - Solo intro melodic cells (4-phrase movement, non-ET D5 `614 Hz`, A5 `917 Hz`):
     - `A4 – D5(614) – A5(917) – D5 – F#4/F#5 – F#5` (**D / F#m**)
     - `A4 – D5 – A5 – D5 – B4/F#5 – F#5` (**Bm7 / D6**)
     - `G#4(419) – B4 – G#4 – D5 – G#4 – D5 – B4 – F#5` (**neutral-G/G# shimmer over Bm**)
     - `A4 – D5 – A5 – D5 – F#4/F#5 – F#5` (**D**) → `A4 – C#5 – A5 – A4 – E5 – E5 – A4 – C#5` (**A major**)
   - Once the band enters (C00–C01), the mbira locks onto the 48-pulse cycle in the same upper-mid register (`379–917 Hz`), interleaving with Guitar 1.
2. **Guitar 1 — Right-Panned Palm-Muted Ostinato (`pan > +0.25`, 12 vocal-free cycles) — HIGH confidence on harmonic skeleton & register (76.0% mean cycle consistency; 34/48 pulses ≥70% consistent); MEDIUM on exact fret/muting micro-ghosts:**
   - Register: `A3–F#5` (equal-tempered, `D5 = 597.7 Hz`). Continuous *kushaura*-role rhythmic motor:
     - **Bar 1 (p=00–11):** `C#4/A3/E4 → A4 → C#5 → F#5/F#4 → A4 → A3/E4` (**A → F#m → A**)
     - **Bar 2 (p=12–23):** `E4/A3 → A5 → D5/D4 → F#5/F#4 → A4 → D5 → B3/B5` (**D → Bm**)
     - **Bar 3 (p=24–35):** `B5/B3 → A5 → D5/D4 → G/G#3(205Hz)–G#4(416Hz)–B4 → B3 → F#5(100%)` (**Bm → G/G# shimmer → Bm**)
     - **Bar 4 (p=36–47):** `F#5 → A4 → D5/D4 → F#5/F#4 → A4 → A3/E4/E5` (**Bm → D → F#m → A**)
3. **Guitar 2 — Left-Panned Answering / Lead Guitar (`pan < -0.25`, 10 hot-Left vocal-free cycles C21–C25 & C30–C34) — MEDIUM confidence on fixed landing points (57.1% mean consistency; 15/48 pulses ≥70%); LOW on fixed note-for-note line (because it improvises/varies cycle to cycle):**
   - Register: brighter/higher (`D4–C#6`). Sits back (`-30 dB`) under vocals, jumps **+6.5 dB** in the solo break and outro.
   - High-consistency structural landing points (70–100% of cycles): `F#4/F#5` (p=07–09), **`D4 (90%) → D5 (100%)`** (p=13–14), `B5 (70–80%)` (p=23–24, 31, 33), **`B5 (100%)`** (p=35–36), **`D6 (80%)`** (p=39), **`A5 (100%)`** (p=47).
4. **Bass (Center, 50–165 Hz, 35 cycles, kick-rejected harmonic comb + H1) — HIGH confidence on harmonic roots (82.4% H1 consistency, 33/48 pulses ≥70%); MEDIUM on passing fills:**
   - Anchors the 6-pulse/12-pulse landmarks: `A1/A2 (94%) → E2 (91%, p=11) | D2 (91%, p=15) → F#2 (80%) → G2 (77%) → D2 (91%, p=21) → B2 (p=23) | D2 (88%, p=27) → G2 (97%!, p=29) → A2 (85%, p=30) → D2 (94%, p=33) → B2 (p=35) | D2 (91%, p=39) → F#2 (85%, p=41) → G2 (88%, p=42) → A`.
   - Note on Bar 3 middle (`p=28–32`): bass plays a rock-solid **`G2`** (`99.6 Hz`, 97% consistent) while the mid-register holds a neutral `G/G#` (`205.1 Hz / 416.0 Hz`) from the mbira/guitar interaction — giving *Marehwarehwa* its signature modal tension.
5. **Hosho / Hi-Hat & Kick (35 cycles) — HIGH confidence:**
   - 5–12 kHz positive flux folded over 12 pulses shows strong **every-3rd-pulse (dotted-quarter) accents** (`p ≡ 2 mod 3`: `0.81, 0.81, 0.90, 1.00`) with secondary strokes on `00 (0.79)` and `06 (0.85)` — classic Shona 12/8 *hosho*/hi-hat drive.

### 8.5 How the Layers Interlock (Design Takeaways for Original Parts)

- **Role separation by register & stereo:** Mbira occupies the upper-mid center-right with pure gourd-resonated fundamentals; Guitar 1 sits Right in the low-mid/mid (`A3–F#5`) as a tight palm-muted *kushaura*-like ostinato; Guitar 2 sits Left in the upper register (`D4–C#6`), leaving space and landing crisp melodic answers on Bar 2 (`D5`), Bar 3 (`B5`), and Bar 4 (`D6/A5`).
- **Original in-style preview rendered (private, not in app):** (local working files) (32.4s, 4 cycles at 118.7 bpm dotted-quarter / 8.09s cycle in D Nyamaropa traditional cents, all new notes; measured pitch ≤3.87c max, onset latency ≤0.023ms, 0 clips; nobody has listened yet).
