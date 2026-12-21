/** Musical data for Playable Ngoni: tunings, layouts, interlocking songs, and study links. */

export type LayoutId = "6" | "10" | "12";
export type VoiceId = "kamale" | "donso";
export type Hand = "L" | "R";
export type VariationStyle = "core" | "bass" | "high" | "sync" | "dense" | "sparse";
export type LessonStage = "bass" | "lead" | "full";

export interface TuningDef {
  id: string;
  label: string;
  defaultRoot: string;
  semis: number[];
  note: string;
}

export interface LayoutDef {
  id: LayoutId;
  label: string;
  count: number;
  voice: VoiceId;
  defaultTuning: string;
  note: string;
}

export interface StringSpec {
  id: string;
  rank: number;
  side: Hand;
  degree: number;
  octave: number;
  shortcut: string;
}

export interface NgoniHit {
  deg: number;
  oct: number;
}

export interface NgoniStep {
  bass: NgoniHit[];
  lead: NgoniHit[];
  perc: 0 | 1 | 2 | 3;
}

export interface SongDef {
  id: string;
  label: string;
  meter: string;
  defaultBpm: number;
  stepsPerBeat: number;
  about: string;
  steps: NgoniStep[];
}

export interface VariationConfig {
  style: VariationStyle;
  highLines: boolean;
}

export interface StudyVideo {
  title: string;
  channel: string;
  url: string;
  note: string;
}

export interface StudyPiece {
  id: string;
  heading: string;
  intro: string;
  videos: StudyVideo[];
}

export const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];

export const ROOT_MIDI: Record<string, number> = {
  C: 48,
  D: 50,
  Eb: 51,
  E: 52,
  F: 53,
  G: 43,
  A: 45,
  Bb: 46,
};

export const ROOT_OPTIONS = ["C", "D", "Eb", "E", "F", "G", "A", "Bb"].map((r) => ({ value: r, label: r }));

export const TUNINGS: TuningDef[] = [
  {
    id: "wassoulou",
    label: "Kamale Ngoni · Wassoulou Minor Pentatonic",
    defaultRoot: "E",
    semis: [0, 3, 5, 7, 10],
    note: "Wassoulou pentatonic (1 b3 4 5 b7) used across Kamale Ngoni songs from Mali and Burkina Faso.",
  },
  {
    id: "kamale10",
    label: "Kamale Ngoni 10-string · Wassoulou",
    defaultRoot: "E",
    semis: [0, 3, 5, 7, 10],
    note: "Same Wassoulou pentatonic on the 10-string Kamale layout, a common teaching instrument.",
  },
  {
    id: "donso",
    label: "Donso Ngoni · Hunter Pentatonic",
    defaultRoot: "D",
    semis: [0, 2, 5, 7, 10],
    note: "Open hunter pentatonic (1 2 4 5 b7) for Donso Ngoni praise songs.",
  },
  {
    id: "major_pent",
    label: "Major Pentatonic / Bright Kamale",
    defaultRoot: "G",
    semis: [0, 2, 4, 7, 9],
    note: "Bright major pentatonic (1 2 3 5 6) heard in some Bamako and kora-adjacent ngoni lines.",
  },
  {
    id: "dorian",
    label: "Dorian Mande",
    defaultRoot: "A",
    semis: [0, 2, 3, 5, 7, 9, 10],
    note: "Seven-note Mande Dorian colour (1 2 b3 4 5 6 b7).",
  },
];

export const LAYOUTS: LayoutDef[] = [
  {
    id: "12",
    label: "Kamale Ngoni 12-string",
    count: 12,
    voice: "kamale",
    defaultTuning: "wassoulou",
    note: "Full Wassoulou Kamale Ngoni: left-hand bass ostinato, right-hand melody.",
  },
  {
    id: "10",
    label: "Kamale Ngoni 10-string",
    count: 10,
    voice: "kamale",
    defaultTuning: "kamale10",
    note: "Ten-string Kamale Ngoni, the layout used in many Bobo-Dioulasso lessons.",
  },
  {
    id: "6",
    label: "Donso Ngoni 6-string",
    count: 6,
    voice: "donso",
    defaultTuning: "donso",
    note: "Six-string hunter's harp-lute with a deeper calabash and longer decay.",
  },
];

export const VARIATION_DEFAULT: VariationConfig = { style: "core", highLines: false };

export const VARIATION_STYLE_OPTIONS: Array<{ value: VariationStyle; label: string }> = [
  { value: "core", label: "Core (Standard)" },
  { value: "bass", label: "Bass Drive (Ostinato)" },
  { value: "high", label: "High Line (Singing)" },
  { value: "sync", label: "Syncopated Weave" },
  { value: "dense", label: "Dense / Driving" },
  { value: "sparse", label: "Sparse / Open" },
];

export const STAGE_OPTIONS: Array<{ value: LessonStage; label: string }> = [
  { value: "bass", label: "1. Bass / Ostinato" },
  { value: "lead", label: "2. Lead / Melody" },
  { value: "full", label: "3. Full Groove" },
];

const SHORTCUTS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="];

function h(deg: number, oct: number): NgoniHit {
  return { deg, oct };
}

function step(bass: NgoniHit[], lead: NgoniHit[], perc: 0 | 1 | 2 | 3): NgoniStep {
  return { bass, lead, perc };
}

export const SONGS: SongDef[] = [
  {
    id: "yiriba",
    label: "Yiriba / Jiriba",
    meter: "12/8",
    defaultBpm: 108,
    stepsPerBeat: 3,
    about:
      "Bobo-Dioulasso Jula cycle: left-hand bass holds the pulse while the right hand answers with the pentatonic Yiriba melody.",
    steps: [
      step([h(0, 0)], [h(3, 1)], 2),
      step([], [h(4, 1)], 0),
      step([h(0, 0)], [], 1),
      step([h(3, 0)], [h(2, 1)], 1),
      step([], [h(3, 1)], 0),
      step([h(0, 0)], [], 1),
      step([h(4, 0)], [h(4, 1)], 2),
      step([], [h(3, 1)], 0),
      step([h(0, 0)], [h(2, 1)], 1),
      step([h(3, 0)], [], 1),
      step([], [h(1, 1)], 0),
      step([h(0, 0)], [h(0, 1)], 1),
      step([h(0, 0)], [h(3, 1)], 2),
      step([], [h(4, 1)], 0),
      step([h(0, 0)], [h(3, 2)], 1),
      step([h(3, 0)], [h(2, 1)], 1),
      step([], [], 0),
      step([h(0, 0)], [h(3, 1)], 1),
      step([h(4, 0)], [h(1, 1)], 2),
      step([], [h(2, 1)], 0),
      step([h(0, 0)], [h(3, 1)], 1),
      step([h(3, 0)], [h(0, 1)], 1),
      step([], [h(1, 1)], 0),
      step([h(0, 0)], [h(0, 1)], 1),
    ],
  },
  {
    id: "sinte",
    label: "Sinte Konofe",
    meter: "12/8",
    defaultBpm: 112,
    stepsPerBeat: 3,
    about:
      "Foundational Bambara / Dioula pentatonic cycle. Bass strings keep the calabash pocket; treble strings carry Sin Té Kono Fè.",
    steps: [
      step([h(0, 0)], [h(0, 1)], 2),
      step([], [h(1, 1)], 0),
      step([h(0, 0)], [h(2, 1)], 1),
      step([h(2, 0)], [], 1),
      step([], [h(3, 1)], 0),
      step([h(0, 0)], [h(2, 1)], 1),
      step([h(3, 0)], [h(4, 1)], 2),
      step([], [h(3, 1)], 0),
      step([h(0, 0)], [h(2, 1)], 1),
      step([h(2, 0)], [h(1, 1)], 1),
      step([], [], 0),
      step([h(0, 0)], [h(0, 1)], 1),
      step([h(0, 0)], [h(3, 1)], 2),
      step([], [h(4, 1)], 0),
      step([h(0, 0)], [h(3, 1)], 1),
      step([h(2, 0)], [h(2, 1)], 1),
      step([], [h(1, 1)], 0),
      step([h(0, 0)], [h(2, 1)], 1),
      step([h(3, 0)], [h(3, 1)], 2),
      step([], [h(2, 1)], 0),
      step([h(0, 0)], [h(1, 1)], 1),
      step([h(2, 0)], [], 1),
      step([], [h(0, 1)], 0),
      step([h(0, 0)], [h(0, 1)], 1),
    ],
  },
  {
    id: "bobo_solo",
    label: "Bobo-Dioulasso Solo Groove",
    meter: "4/4",
    defaultBpm: 96,
    stepsPerBeat: 2,
    about:
      "Solo Kamale Ngoni pocket inspired by Bobo-Dioulasso phrasing: steady bass thumb, unhurried right-hand answers.",
    steps: [
      step([h(0, 0)], [h(3, 1)], 2),
      step([], [h(4, 1)], 1),
      step([h(0, 0)], [h(2, 1)], 1),
      step([h(3, 0)], [], 0),
      step([h(0, 0)], [h(3, 1)], 2),
      step([], [h(1, 1)], 1),
      step([h(4, 0)], [h(2, 1)], 1),
      step([h(0, 0)], [h(0, 1)], 0),
      step([h(0, 0)], [h(4, 1)], 2),
      step([], [h(3, 1)], 1),
      step([h(0, 0)], [h(2, 1)], 1),
      step([h(3, 0)], [h(3, 2)], 0),
      step([h(0, 0)], [h(1, 1)], 2),
      step([], [h(2, 1)], 1),
      step([h(4, 0)], [h(0, 1)], 1),
      step([h(0, 0)], [], 0),
    ],
  },
  {
    id: "wassoulou",
    label: "Wassoulou Groove",
    meter: "12/8",
    defaultBpm: 120,
    stepsPerBeat: 3,
    about: "Rolling Wassoulou 12/8: thumb bass on the beat, melody sitting in the triplet gaps.",
    steps: [
      step([h(0, 0)], [h(4, 1)], 2),
      step([h(1, 0)], [], 0),
      step([], [h(3, 1)], 1),
      step([h(0, 0)], [h(2, 1)], 1),
      step([], [], 0),
      step([h(1, 0)], [h(4, 1)], 1),
      step([h(0, 0)], [h(3, 1)], 2),
      step([], [h(2, 1)], 0),
      step([h(1, 0)], [h(4, 1)], 1),
      step([h(0, 0)], [], 1),
      step([], [h(1, 1)], 0),
      step([h(1, 0)], [h(0, 1)], 1),
      step([h(0, 0)], [h(4, 1)], 2),
      step([h(1, 0)], [h(3, 2)], 0),
      step([], [h(4, 1)], 1),
      step([h(0, 0)], [h(2, 1)], 1),
      step([], [], 0),
      step([h(1, 0)], [h(3, 1)], 1),
      step([h(0, 0)], [h(4, 1)], 2),
      step([], [h(2, 1)], 0),
      step([h(1, 0)], [h(1, 1)], 1),
      step([h(0, 0)], [], 1),
      step([h(1, 0)], [h(2, 1)], 0),
      step([], [h(0, 1)], 1),
    ],
  },
  {
    id: "bamako",
    label: "Bamako Night",
    meter: "4/4",
    defaultBpm: 88,
    stepsPerBeat: 2,
    about: "Slower Bamako night groove: spacious bass ostinato and a singing upper line.",
    steps: [
      step([h(0, 0)], [], 2),
      step([], [h(3, 1)], 1),
      step([h(0, 0)], [h(4, 1)], 1),
      step([h(2, 0)], [], 0),
      step([h(0, 0)], [h(2, 1)], 2),
      step([], [h(3, 1)], 1),
      step([h(3, 0)], [h(1, 1)], 1),
      step([h(0, 0)], [], 0),
      step([h(0, 0)], [h(4, 1)], 2),
      step([], [h(3, 2)], 1),
      step([h(0, 0)], [h(2, 1)], 1),
      step([h(2, 0)], [h(3, 1)], 0),
      step([h(0, 0)], [], 2),
      step([], [h(1, 1)], 1),
      step([h(3, 0)], [h(0, 1)], 1),
      step([h(0, 0)], [h(0, 1)], 0),
    ],
  },
  {
    id: "sankaran",
    label: "Sankaran",
    meter: "12/8",
    defaultBpm: 116,
    stepsPerBeat: 3,
    about: "Sankaran-region interlock: bass fifths under a circling pentatonic lead.",
    steps: [
      step([h(0, 0)], [h(2, 1)], 2),
      step([], [h(3, 1)], 0),
      step([h(3, 0)], [], 1),
      step([], [h(4, 1)], 1),
      step([h(0, 0)], [h(3, 1)], 0),
      step([h(4, 0)], [], 1),
      step([h(0, 0)], [h(2, 1)], 2),
      step([], [h(1, 1)], 0),
      step([h(3, 0)], [h(2, 1)], 1),
      step([], [h(0, 1)], 1),
      step([h(0, 0)], [], 0),
      step([h(4, 0)], [h(1, 1)], 1),
      step([h(0, 0)], [h(4, 1)], 2),
      step([], [h(3, 1)], 0),
      step([h(3, 0)], [h(4, 1)], 1),
      step([], [h(2, 1)], 1),
      step([h(0, 0)], [h(3, 2)], 0),
      step([h(4, 0)], [], 1),
      step([h(0, 0)], [h(2, 1)], 2),
      step([], [h(3, 1)], 0),
      step([h(3, 0)], [h(1, 1)], 1),
      step([], [h(2, 1)], 1),
      step([h(0, 0)], [h(0, 1)], 0),
      step([h(4, 0)], [], 1),
    ],
  },
];

export const STUDY_PIECES: StudyPiece[] = [
  {
    id: "yiriba",
    heading: "Yiriba / Jiriba (Bobo-Dioulasso)",
    intro:
      "Pentatonic Jula tradition from Bobo-Dioulasso, Burkina Faso. “Yiriba” / “Jiriba” is commonly glossed as “big tree,” a song celebrating the resilience and wisdom of elders.",
    videos: [
      {
        title: "German woman playing the Ngoni in Burkina Faso (Jiriba Rhythm)",
        channel: "Belleville Ngoni",
        url: "https://www.youtube.com/watch?v=2zvxkVW8hlo",
        note: "10-minute Kamele Ngoni session filmed in Bobo-Dioulasso with ngoni teacher Adama Diabate; great for hearing the core Jiriba bass-and-treble groove pocket, steady cycle, and teacher/student phrasing.",
      },
      {
        title: "Dramane Kone and Rob Usher playing the N'goni Yiriba rhythm from Burkina Faso and improvisation",
        channel: "djembebalafon",
        url: "https://www.youtube.com/watch?v=WwkLe6Keo9U",
        note: "Burkina Faso Kamele Ngoni Yiriba groove with live melodic improvisation over the core pentatonic pattern.",
      },
      {
        title: "Sali Diabate's Afro Faso rehearsing Yiriba",
        channel: "Yacou Konate",
        url: "https://music.youtube.com/watch?v=qEFPZ1H71Fc",
        note: "Bobo-Dioulasso Jula ensemble on balafons, djembes, dundun, and bara; ideal for hearing how the Bobo balafon melody and percussion pocket interlock with Yiriba's ngoni phrasing.",
      },
      {
        title: 'Yiriba, a "Ngoni song" played on the Kora',
        channel: "Albert Distelbrink",
        url: "https://www.youtube.com/watch?v=1x9u97yAmPc",
        note: 'Pentatonic interpretation of Yiriba ("big tree", celebrating the resilience and wisdom of elders) showing the core melody clearly stripped down to plucked harp-lute lines.',
      },
      {
        title: "MORIBAYA - Yiriba live concert, balafon african music",
        channel: "Moribaya",
        url: "https://www.youtube.com/watch?v=mgUJXLficPg",
        note: "Full-length live balafon and percussion arrangement of Yiriba showing song form, dynamics, and breaks.",
      },
    ],
  },
  {
    id: "sinte",
    heading: "Sinte Konofe (Sin Té Kono Fè)",
    intro:
      "Foundational pentatonic Bambara/Dioula balafon and Kamele Ngoni piece from Burkina Faso / Mali. The proverb means “Birds have no breasts, yet God/Nature feeds their young.”",
    videos: [
      {
        title: "4 -Ngoni Tutorial Beginners : Sinte Konofe by Alex Wielemans",
        channel: "Wassolon Groove",
        url: "https://www.youtube.com/watch?v=gC8ddYRHw8M",
        note: "12:39 beginner Kamele Ngoni tutorial (Wassolon Groove) with tuning at 2:02, pattern explanations at 2:34, and slow play-along at 10:22.",
      },
      {
        title: "Sinte Konofe - Fina Ahimsa & Dominique Zuniga | Kamele Ngoni + Calabash",
        channel: "Fina Ahimsa",
        url: "https://www.youtube.com/watch?v=feijauIcUMY",
        note: "Clean bass Kamele Ngoni + calabash duet showing the core groove pocket.",
      },
      {
        title: "PaPa GoNi @ TukaTuka 2016 - Sinte Konofe - XXL with guests!",
        channel: "PaPa GoNi",
        url: "https://www.youtube.com/watch?v=3WNaQcJoJJY",
        note: "16-minute live ensemble with dual ngonis, balafon (Paul Nas), and djembe showing full-band phrasing and solos.",
      },
      {
        title: "Sinté Könöfè - Balafon, Djembe & Bass Drums from Burkina Faso",
        channel: "World Beat 101",
        url: "https://www.youtube.com/watch?v=c6O2d7hrvaw",
        note: 'Salif "Malima" Kone playing the traditional Burkina Faso pentatonic balafon, djembe, and bass drum foundation.',
      },
      {
        title: '"Sinte Kono fè", a pentatonic Bala and Ngoni song; interpretation on the heptatonic Kora',
        channel: "Albert Distelbrink",
        url: "https://www.youtube.com/watch?v=eC-vTerVdlM",
        note: "Albert Distelbrink's stripped-down plucked arrangement highlighting the core pentatonic melody.",
      },
    ],
  },
  {
    id: "bobo-solo",
    heading: "Bobo-Dioulasso Solo & Improvisation",
    intro:
      "Solo Kamele Ngoni playing from Bobo-Dioulasso, for studying phrasing, touch, and improvisation outside a single named cycle.",
    videos: [
      {
        title: "Salutation de Bobo-Dioulasso ! N'goni fola Aboubakar Traoré",
        channel: "Balima",
        url: "https://www.youtube.com/watch?v=dkJOD4VjFeo",
        note: '2:42 solo Kamele Ngoni improvisation from Bobo-Dioulasso by Aboubakar Traoré ("Petite improvisation juste en passant", aboubakartraore.net); great for studying solo Bobo-Dioulasso ngoni phrasing, touch, and improvisation.',
      },
    ],
  },
];

export const STUDY_VIDEO_IDS = [
  "2zvxkVW8hlo",
  "WwkLe6Keo9U",
  "qEFPZ1H71Fc",
  "1x9u97yAmPc",
  "mgUJXLficPg",
  "gC8ddYRHw8M",
  "feijauIcUMY",
  "3WNaQcJoJJY",
  "c6O2d7hrvaw",
  "eC-vTerVdlM",
  "dkJOD4VjFeo",
] as const;

export function layoutById(id: LayoutId): LayoutDef {
  return LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];
}

export function tuningById(id: string): TuningDef {
  return TUNINGS.find((t) => t.id === id) ?? TUNINGS[0];
}

export function songById(id: string): SongDef {
  return SONGS.find((s) => s.id === id) ?? SONGS[0];
}

export function buildStrings(count: number, tuning: TuningDef): StringSpec[] {
  const out: StringSpec[] = [];
  const len = Math.max(1, tuning.semis.length);
  const bassCount = Math.ceil(count / 2);
  for (let rank = 0; rank < count; rank++) {
    out.push({
      id: "s" + rank,
      rank,
      side: rank < bassCount ? "L" : "R",
      degree: rank % len,
      octave: Math.floor(rank / len),
      shortcut: SHORTCUTS[rank] ?? "",
    });
  }
  return out;
}

export function visualOrder(strings: StringSpec[]): StringSpec[] {
  const left = strings.filter((s) => s.side === "L").sort((a, b) => b.rank - a.rank);
  const right = strings.filter((s) => s.side === "R").sort((a, b) => a.rank - b.rank);
  return [...left, ...right];
}

export function midiForString(tuning: TuningDef, root: string, spec: StringSpec): number {
  const rootMidi = ROOT_MIDI[root] ?? 52;
  return rootMidi + tuning.semis[spec.degree] + spec.octave * 12;
}

export function noteNameForMidi(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return NOTE_NAMES[pc] + oct;
}

export function resolveHit(strings: StringSpec[], hit: NgoniHit, preferHigh: boolean): StringSpec | null {
  const matches = strings.filter((s) => s.degree === hit.deg);
  if (matches.length === 0) return strings[Math.min(strings.length - 1, Math.max(0, hit.deg))] ?? null;
  const targetOct = preferHigh ? hit.oct + 1 : hit.oct;
  let best = matches[0];
  let bestDist = Math.abs(best.octave - targetOct);
  for (const m of matches) {
    const d = Math.abs(m.octave - targetOct);
    if (d < bestDist || (d === bestDist && (preferHigh ? m.octave > best.octave : m.rank < best.rank))) {
      best = m;
      bestDist = d;
    }
  }
  return best;
}

function cloneStep(s: NgoniStep): NgoniStep {
  return {
    bass: s.bass.map((x) => ({ ...x })),
    lead: s.lead.map((x) => ({ ...x })),
    perc: s.perc,
  };
}

export function applyVariation(steps: NgoniStep[], variation: VariationConfig, cycle: number): NgoniStep[] {
  const highOn = variation.highLines || variation.style === "high";
  return steps.map((raw, i) => {
    const s = cloneStep(raw);
    if (variation.style === "bass") {
      if (s.bass.length === 0 && i % 2 === 0) s.bass = [{ deg: 0, oct: 0 }];
      s.bass = s.bass.map((hit) => ({ deg: hit.deg, oct: 0 }));
    }
    if (variation.style === "sync") {
      if (i % 3 === 1 && s.lead.length > 0) {
        s.lead = s.lead.map((hit) => ({ deg: (hit.deg + 1) % 5, oct: hit.oct }));
      }
    }
    if (variation.style === "dense") {
      if (s.lead.length === 0 && i % 2 === 1) s.lead = [{ deg: (i + cycle) % 5, oct: 1 }];
      if (s.bass.length === 0 && i % 4 === 2) s.bass = [{ deg: 0, oct: 0 }];
    }
    if (variation.style === "sparse") {
      if (i % 2 === 1) s.lead = [];
      if (i % 3 === 2) s.bass = s.bass.slice(0, 1);
    }
    if (highOn) {
      if (s.lead.length === 0 && i % 3 === 0) s.lead = [{ deg: (2 + (i % 3)) % 5, oct: 2 }];
      s.lead = s.lead.map((hit) => ({ deg: hit.deg, oct: Math.max(hit.oct, 2) }));
    }
    return s;
  });
}

export function stageFilter(step: NgoniStep, stage: LessonStage): NgoniStep {
  if (stage === "bass") return { bass: step.bass, lead: [], perc: step.perc };
  if (stage === "lead") return { bass: [], lead: step.lead, perc: step.perc };
  return step;
}

export function variationIsNeutral(v: VariationConfig): boolean {
  return v.style === "core" && !v.highLines;
}
