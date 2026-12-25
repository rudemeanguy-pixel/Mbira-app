/**
 * Honest, verified provenance for Mbira Bliss.
 * Visible UI attribution lives here and in SourcesCredits.tsx.
 * Do not invent citations: pending measurement notes stay labeled as pending.
 */

export const SOURCE_URLS = {
  mbiraOnline: "https://mbira.online/",
  sympatheticResonances: "https://sympathetic-resonances.org/",
  nhemamusasaPiece: "https://sympathetic-resonances.org/view_piece/123",
  bukatiendePiece: "https://sympathetic-resonances.org/view_piece/654",
  vcsl: "https://github.com/sgossner/VCSL",
  freepats: "https://freepats.zenvoid.org/",
  freepatsElectric: "https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html",
  freepatsAcoustic: "https://freepats.zenvoid.org/Guitar/acoustic-guitar.html",
  mahealaniRecording: "https://youtu.be/Gv26W11BSZQ",
  magayaMahororo: "https://www.youtube.com/watch?v=coNnSWdusiY",
  githubIssues: "https://github.com/rudemeanguy-pixel/Mbira-app/issues",
  cc0: "https://creativecommons.org/publicdomain/zero/1.0/",
  mbiraOrgShonaMusic: "https://mbira.org/what-is-mbira/mbira-music/shona-mbira-music/",
  othnellNgomaTypes: "https://ngomamusicanddance.art.blog/2020/06/02/type-of-ngoma-in-zimbabwe/",
  chamisaNgomaAdaptation: "https://doi.org/10.21504/amj.v10i3.2195",
  tirikotiHoshoNgoma: "https://www.mbira.online/archive/tirikoti-family-hosho-and-ngoma-lessons",
  chemutengureKushaura: "https://www.youtube.com/watch?v=zk-eShwNXnk",
  chemutengureKutsinhira: "https://www.youtube.com/watch?v=GQfHAgLi8w4",
} as const;

export const PENDING_PRESET_CITATION =
  "Preset interval table — published measurement / recording citation pending";

export const GANDANGA_CITATION_PENDING =
  "Labeled as Tute Chigamba Gandanga intervals; published measurement citation to be documented";

export type SongProvenanceKind = "exact" | "audio-analysis" | "algorithmic";

export interface SourceLink {
  label: string;
  href: string;
}

export interface Acknowledgment {
  id: string;
  name: string;
  role: string;
  links: SourceLink[];
  note: string;
}

export interface SongProvenance {
  id: string;
  label: string;
  kind: SongProvenanceKind;
  category: string;
  summary: string;
  links: SourceLink[];
}

export interface TuningProvenance {
  id: string;
  label: string;
  cents: readonly number[];
  citation: string;
  citationStatus: "cited" | "measured" | "pending";
  descriptiveNote?: string;
  links: SourceLink[];
}

export interface SoundSource {
  id: string;
  name: string;
  summary: string;
  links: SourceLink[];
}

export const ACKNOWLEDGMENTS: Acknowledgment[] = [
  {
    id: "ancestors-zimbabwe",
    name: "The ancestors (vadzimu), the people of Zimbabwe, and Zimbabwean mbira musicians and lineage holders",
    role: "First honor for the living tradition this instrument studies",
    links: [],
    note:
      "Mbira Bliss is offered in honor of the ancestors who made this music, the people of Zimbabwe, and the Zimbabwean mbira musicians and lineage holders who keep mbira dzavadzimu alive.",
  },
  {
    id: "mbira-dzenharira",
    name: "Mbira dzeNharira",
    role: "Founded and led by Tendayi “Samaita” Gahamadze",
    links: [],
    note:
      "Mbira dzeNharira, founded and led by Tendayi “Samaita” Gahamadze, is honored here for the Nharira / Mawungira eNharira orchestra lineage that informs this app’s 4-mbira study path.",
  },
  {
    id: "nyamasvisva",
    name: "Nyamasvisva",
    role: "Nyamasvisva MaAfrica — original Mbira dzeNharira / Mawungira eNharira",
    links: [],
    note:
      "Nyamasvisva MaAfrica is credited as an original Mbira dzeNharira / Mawungira eNharira musician. The Herald prints the name as Tichaona “Nyamasvisva” MaAfrica.",
  },
  {
    id: "chigwedere-magaya",
    name: "Mugove wekwa Chigwedere / Gwenyambira (mwana) wa Chigwedere & Cosmas Magaya",
    role: "23/24-key high-nhetete (R9/R10) layout credit",
    links: [{ label: "Mahororo Kushaura 3", href: SOURCE_URLS.magayaMahororo }],
    note:
      "High-nhetete layout credit: Mugove wekwa Chigwedere / Gwenyambira (mwana) wa Chigwedere, Zimbabwe Mbira (Dr. P. Chigwedere). Cosmas Magaya’s traditional 23-key mbira ends at R9 (Mahororo Kushaura 3, 09:54–10:45). Chemutengure (P1) is an FFT-verified teaching skeleton from Mugove’s Kushaura 2 and Kutsinhira 1 Basics lessons, with Nhimutimu story credit Chaka Chawasarira.",
  },
  {
    id: "chaka-chawasarira",
    name: "Chaka Chawasarira",
    role: "Nhimutimu story credit for the Chemutengure teaching skeleton",
    links: [
      { label: "Kushaura 2 (zk-eShwNXnk)", href: SOURCE_URLS.chemutengureKushaura },
      { label: "Kutsinhira 1 Basics (GQfHAgLi8w4)", href: SOURCE_URLS.chemutengureKutsinhira },
    ],
    note:
      "Chemutengure (P1) carries Nhimutimu story credit Chaka Chawasarira, alongside Mugove wekwa Chigwedere’s Kushaura 2 and Kutsinhira 1 Basics lessons.",
  },
  {
    id: "mahealani-uchiyama",
    name: "Māhealani Uchiyama",
    role: "The Sky That Covers Us All (2013) — Mbavarira recording",
    links: [{ label: "Mbavarira recording", href: SOURCE_URLS.mahealaniRecording }],
    note:
      "mbavarira_mahealani is an audio-analyzed combined pattern from Māhealani Uchiyama’s 2013 recording. The A Gandanga intervals for gandanga_mahealani were measured from that same recording (A3 = 220.4 Hz).",
  },
  {
    id: "paul-berliner",
    name: "Paul Berliner",
    role: "The Soul of Mbira — Nhemamusasa transcriptions",
    links: [{ label: "Nhemamusasa transcription", href: SOURCE_URLS.nhemamusasaPiece }],
    note:
      "nhemamusasa, nhemamusasa2, and nhemamusasa3 follow Paul Berliner’s Nhemamusasa transcriptions in The Soul of Mbira, as hosted at sympathetic-resonances.org/view_piece/123.",
  },
  {
    id: "tracey-chigamba",
    name: "Hugh Tracey & Tute Chigamba",
    role: "Nyamaropa cents and Gandanga interval framing",
    links: [],
    note:
      "Nyamaropa-family tunings use Hugh Tracey’s 1963 average Nyamaropa cents, as already noted in this app. Gandanga-family tunings are labeled from Tute Chigamba’s Gandanga interval framing; the exact published measurement citation is still to be verified.",
  },
  {
    id: "andy-fowler",
    name: "Andy Fowler / Mbira Magic",
    role: "7-chord progression framework, public song repertoire pages, and Mbira Song Book 1",
    links: [{ label: "mbira.online", href: SOURCE_URLS.mbiraOnline }],
    note:
      "Honoring Andy Fowler’s teaching work. The app uses his popularized P1–P7 + raised P1 chord-progression framework, catalogues lesson-version master lists from public mbira.online pages, and includes the Mbira Song Book 1 transcription of Bhuka Tiende Variations (bukatiende). Any material included from Mbira Song Book 1 / mbira.online is credited here and will be updated or removed on request.",
  },
  {
    id: "stefan-franke",
    name: "Stefan Franke / Sympathetic Resonances",
    role: "Archive hosting the referenced Nhemamusasa and Bhuka Tiende Variations transcriptions",
    links: [
      { label: "sympathetic-resonances.org", href: SOURCE_URLS.sympatheticResonances },
      { label: "Nhemamusasa /view_piece/123", href: SOURCE_URLS.nhemamusasaPiece },
      { label: "Bhuka Tiende Variations /view_piece/654", href: SOURCE_URLS.bukatiendePiece },
    ],
    note:
      "Sympathetic Resonances hosts the Nhemamusasa transcription (Paul Berliner, The Soul of Mbira) and the Bhuka Tiende Variations transcription (Andy Fowler / Mbira Magic, Mbira Song Book 1) used for the exact built-in songs.",
  },
];

const ALGORITHMIC_SUMMARY =
  "Algorithmic chord-progression pattern generated from the 7-chord system (P1–P7 + raised P1) popularized by Andy Fowler / Mbira Magic (mbira.online). This is not a note-for-note master transcription. The masters list reflects lesson versions catalogued from public mbira.online pages.";

export const SONG_PROVENANCE: SongProvenance[] = [
  {
    id: "nhemamusasa",
    label: "Nhemamusasa (Exact)",
    kind: "exact",
    category: "Exact key-by-key transcriptions",
    summary: "Exact transcription: Paul Berliner, The Soul of Mbira, via Sympathetic Resonances.",
    links: [{ label: "sympathetic-resonances.org/view_piece/123", href: SOURCE_URLS.nhemamusasaPiece }],
  },
  {
    id: "nhemamusasa2",
    label: "Nhemamusasa 2 (Exact)",
    kind: "exact",
    category: "Exact key-by-key transcriptions",
    summary: "Exact transcription: Paul Berliner, The Soul of Mbira, via Sympathetic Resonances.",
    links: [{ label: "sympathetic-resonances.org/view_piece/123", href: SOURCE_URLS.nhemamusasaPiece }],
  },
  {
    id: "nhemamusasa3",
    label: "Nhemamusasa 3 (Exact)",
    kind: "exact",
    category: "Exact key-by-key transcriptions",
    summary: "Exact transcription: Paul Berliner, The Soul of Mbira, via Sympathetic Resonances.",
    links: [{ label: "sympathetic-resonances.org/view_piece/123", href: SOURCE_URLS.nhemamusasaPiece }],
  },
  {
    id: "bukatiende",
    label: "Bukatiende (Exact)",
    kind: "exact",
    category: "Exact key-by-key transcriptions",
    summary: "Exact transcription: Andy Fowler / Mbira Magic, Mbira Song Book 1, via Sympathetic Resonances.",
    links: [
      { label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline },
      { label: "sympathetic-resonances.org/view_piece/654", href: SOURCE_URLS.bukatiendePiece },
    ],
  },
  {
    id: "chemutengure",
    label: "Chemutengure (P1)",
    kind: "exact",
    category: "Exact key-by-key transcriptions",
    summary:
      "FFT-verified teaching skeleton (Kushaura + basic 4-bass Kutsinhira). Mugove wekwa Chigwedere / Gwenyambira (mwana) wa Chigwedere, Zimbabwe Mbira (Dr. P. Chigwedere); Nhimutimu story credit: Chaka Chawasarira. Not a full performance transcription.",
    links: [
      { label: "Kushaura 2 (zk-eShwNXnk)", href: SOURCE_URLS.chemutengureKushaura },
      { label: "Kutsinhira 1 Basics (GQfHAgLi8w4)", href: SOURCE_URLS.chemutengureKutsinhira },
    ],
  },
  {
    id: "mbavarira_mahealani",
    label: "Mbavarira (Māhealani Uchiyama)",
    kind: "audio-analysis",
    category: "Audio-analyzed recording",
    summary:
      "Audio-analyzed combined pattern from Māhealani Uchiyama, The Sky That Covers Us All (2013).",
    links: [{ label: "Māhealani Uchiyama recording", href: SOURCE_URLS.mahealaniRecording }],
  },
  {
    id: "bangiza",
    label: "Bangiza",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "nyamaropa",
    label: "Nyamaropa",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "karigamombe",
    label: "Karigamombe",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "mahororo",
    label: "Mahororo",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "chaminuka",
    label: "Chaminuka ndi Mambo",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "chakwi",
    label: "Chakwi",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "mbavarira",
    label: "Mbavarira (Mavembe)",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "taireva",
    label: "Taireva",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "nyamamusango",
    label: "Nyamamusango",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "marenje",
    label: "Marenje / Nemakonde",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "dande",
    label: "Dande",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "shumba",
    label: "Shumba",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "chipembere",
    label: "Chipembere",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "nhimutimu",
    label: "Nhimutimu",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "karimugomba",
    label: "Karimugomba",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "shumbayemukwasha",
    label: "Shumba Yemukwasha",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "guruswa",
    label: "Guruswa",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
  {
    id: "nhemamusasayepasi",
    label: "Nhemamusasa Yepasi",
    kind: "algorithmic",
    category: "Algorithmic chord-progression patterns",
    summary: ALGORITHMIC_SUMMARY,
    links: [{ label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline }],
  },
];

const TRACEY_CENTS = [0, 162, 343, 516, 684, 852, 1030] as const;
const GANDANGA_CENTS = [0, 121, 297, 456, 652, 777, 953] as const;

export const TUNING_PROVENANCE: TuningProvenance[] = [
  {
    id: "nyamaropa",
    label: "Nyamaropa (Mixolydian, Tracey cents)",
    cents: TRACEY_CENTS,
    citation: "Hugh Tracey 1963 average Nyamaropa cents",
    citationStatus: "cited",
    descriptiveNote: "Most widespread Shona mbira tuning; bright Mixolydian character.",
    links: [],
  },
  {
    id: "magaya",
    label: "Magaya Standard Nyamaropa (Bb)",
    cents: TRACEY_CENTS,
    citation: "Hugh Tracey 1963 average Nyamaropa cents; Cosmas Magaya Bb pitch reference",
    citationStatus: "cited",
    descriptiveNote: "Cosmas Magaya standard Bb pitch Nyamaropa.",
    links: [],
  },
  {
    id: "dongonda",
    label: "Dongonda (Low-shifted Nyamaropa)",
    cents: TRACEY_CENTS,
    citation: "Hugh Tracey 1963 average Nyamaropa cents",
    citationStatus: "cited",
    descriptiveNote: "Lower-register Dongonda voice in the Nyamaropa interval frame.",
    links: [],
  },
  {
    id: "nhemamusasa",
    label: "Nhemamusasa (Nyamaropa Workshop B)",
    cents: TRACEY_CENTS,
    citation: "Hugh Tracey 1963 average Nyamaropa cents; workshop B pitch",
    citationStatus: "cited",
    descriptiveNote: "Classic B-pitch workshop Nyamaropa tuning used in standard Nhemamusasa lessons.",
    links: [],
  },
  {
    id: "gandanga",
    label: "Gandanga / Mavembe (Phrygian-like)",
    cents: GANDANGA_CENTS,
    citation: GANDANGA_CITATION_PENDING,
    citationStatus: "pending",
    descriptiveNote: "Haunting Phrygian-inflected scale.",
    links: [],
  },
  {
    id: "nemakonde",
    label: "Nemakonde (Low Gandanga, F)",
    cents: GANDANGA_CENTS,
    citation: GANDANGA_CITATION_PENDING,
    citationStatus: "pending",
    descriptiveNote: "Deep, resonant low-pitched Mavembe/Gandanga tuning popularized by Forward Kwenda.",
    links: [],
  },
  {
    id: "bass_nemakonde",
    label: "Bass Nemakonde (Deep C#)",
    cents: GANDANGA_CENTS,
    citation: GANDANGA_CITATION_PENDING,
    citationStatus: "pending",
    descriptiveNote: "Extra-low bass register Nemakonde.",
    links: [],
  },
  {
    id: "gandanga_mahealani",
    label: "A Gandanga — Māhealani Uchiyama (measured)",
    cents: [0, 110, 300, 512, 670, 808, 990],
    citation: "Measured from Māhealani Uchiyama’s 2013 recording (A3 = 220.4 Hz)",
    citationStatus: "measured",
    descriptiveNote: "Always uses these measured cents.",
    links: [{ label: "Māhealani Uchiyama recording", href: SOURCE_URLS.mahealaniRecording }],
  },
  {
    id: "dambatsoko",
    label: "Dambatsoko (Mujuru, Ionian-like)",
    cents: [0, 168, 352, 516, 690, 864, 1088],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "Low-pitched Mujuru clan tuning with a raised major seventh.",
    links: [],
  },
  {
    id: "mahororo",
    label: "Mahororo (Dambatsoko family)",
    cents: [0, 174, 360, 512, 694, 870, 1094],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "Close Dambatsoko relative with slightly wider lower-step spacing.",
    links: [],
  },
  {
    id: "katsanzaira",
    label: "Katsanzaira (High Dorian)",
    cents: [0, 168, 306, 510, 688, 860, 1022],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "Sweet, high-pitched Dorian tuning ('first gentle rain before a storm').",
    links: [],
  },
  {
    id: "mazingizi",
    label: "Mazingizi / Samsengere (Low Dorian)",
    cents: [0, 168, 306, 510, 688, 860, 1022],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "Low-register Dorian tuning an octave below Katsanzaira.",
    links: [],
  },
  {
    id: "saungweme",
    label: "Saungweme",
    cents: [0, 155, 330, 505, 680, 845, 1020],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "Traditional eastern Zimbabwean tuning with tightly balanced steps.",
    links: [],
  },
  {
    id: "nyunganyunga",
    label: "Nyunganyunga / Karimba (F)",
    cents: [0, 190, 385, 500, 700, 895, 1015],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "15-key Shona karimba/nyunganyunga F tuning adapted to the mbira layout.",
    links: [],
  },
  {
    id: "chakwi",
    label: "Chakwi (Orchestra rotation)",
    cents: [0, 181, 354, 522, 690, 868, 1038],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "Garikayi orchestra modal rotation of the Tracey interval frame.",
    links: [],
  },
  {
    id: "bangiza",
    label: "Bangiza (Orchestra rotation)",
    cents: [0, 173, 341, 509, 687, 857, 1019],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "Garikayi orchestra modal rotation starting on the third degree.",
    links: [],
  },
  {
    id: "nyabango",
    label: "Nyabango (Orchestra rotation)",
    cents: [0, 168, 336, 514, 684, 846, 1027],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "Lydian-inflected Garikayi orchestra modal rotation.",
    links: [],
  },
  {
    id: "taireva",
    label: "Taireva (Orchestra rotation)",
    cents: [0, 168, 346, 516, 678, 859, 1032],
    citation: PENDING_PRESET_CITATION,
    citationStatus: "pending",
    descriptiveNote: "Garikayi orchestra modal rotation on the fifth degree.",
    links: [],
  },
];

export const SOUND_SOURCES: SoundSource[] = [
  {
    id: "real_mbira",
    name: "Mbira (With Buzzer) and Mbira (No Buzzer)",
    summary:
      "Ten CC0 single-tine studio recordings from the Versilian Community Sample Library (VCSL), instrument set Mbira dzaVadzimu Nyamaropa, Zimbabwe, Low B. The app pitch-shifts those single-key plucks across the board. Per-sample source URLs are listed in public/samples/manifest.json.",
    links: [{ label: "VCSL (CC0)", href: SOURCE_URLS.vcsl }],
  },
  {
    id: "synth_mbira",
    name: "Resonator buzz and pure synth mbira voices",
    summary: "Synthesized in Web Audio. These voices are generated tones, not recordings.",
    links: [],
  },
  {
    id: "guitars",
    name: "Karigamombe electric and Tuku-style acoustic guitars",
    summary:
      "FreePats CC0 samples: Electric Guitar FSBS (clean), version 2026-08-07, and Spanish classical guitar, version 2019-06-18. The Chimurenga electric and Tuku-style acoustic patterns were written for Karigamombe; they are original parts, not transcriptions.",
    links: [
      { label: "FreePats (CC0)", href: SOURCE_URLS.freepats },
      { label: "Electric Guitar FSBS (clean)", href: SOURCE_URLS.freepatsElectric },
      { label: "Spanish classical guitar", href: SOURCE_URLS.freepatsAcoustic },
    ],
  },
  {
    id: "hosho",
    name: "Hosho",
    summary: "Synthesized in Web Audio. No hosho recording is used.",
    links: [],
  },
  {
    id: "ngoma",
    name: "Ngoma",
    summary:
      "Synthesized ngoma (no CC0 Zimbabwean ngoma recording available yet). The low voice sits near 95 Hz, the mid open tone near 170 Hz, and the soft muted/slap near 320–420 Hz. Those frequency ranges are design choices for this synthesizer, not measured drum tunings. No conga, bongo, djembe, darbuka, or other non-Zimbabwean drum sample is substituted. The only v1 pattern is a placeholder guide pulse, not a transcription from a master drummer, and it is not mhande, dinhe, dandanda, or jiti dance-drumming.",
    links: [],
  },
];

export const NGOMA_STUDY_LEADS: Acknowledgment[] = [
  {
    id: "mbira-org-drum",
    name: "MBIRA (Erica Azim)",
    role: "Shona Mbira Music — hosho, and a softly played drum in some areas",
    links: [{ label: "Shona Mbira Music", href: SOURCE_URLS.mbiraOrgShonaMusic }],
    note:
      "MBIRA writes that hosho complete the mbira ensemble and that “In some areas, a drum played softly may also be included.” This app’s ngoma layer is a quiet optional accompaniment, not a claimed transcription of any regional drum part.",
  },
  {
    id: "othnell-moyo-ngoma",
    name: "Othnell “Mangoma” Moyo",
    role: "Types of Ngoma in Zimbabwe Part 1 (2 Jun 2020) — two differently pitched bira drums",
    links: [{ label: "Types of Ngoma in Zimbabwe Part 1", href: SOURCE_URLS.othnellNgomaTypes }],
    note:
      "Othnell “Mangoma” Moyo describes KaRanga Mhande, Bira, and Shangara/Mbakumba using two drums with different pitches, with the kutsinhira concept. The app’s default “Low + high response” voice is inspired by that lead/response description. It is not a transcription of a named bira drum part.",
  },
  {
    id: "vimbai-chamisa-ngoma",
    name: "Vimbai Chamisa",
    role: "African Music 10(3), 2017, pp. 45–61 — dance-drumming genres contrasted with mbira contexts",
    links: [{ label: "DOI 10.21504/amj.v10i3.2195", href: SOURCE_URLS.chamisaNgomaAdaptation }],
    note:
      "Chamisa’s 2017 article treats mhande, dinhe, dandanda, and related ngoma genres as dance-drumming musics with their own repertoires. Those dance-drumming rhythms are not shipped here and are not labeled as mbira dzavadzimu accompaniment.",
  },
  {
    id: "tirikoti-hosho-ngoma",
    name: "Tirikoti Family / Andy Fowler / Mbira Magic",
    role: "Hosho + Ngoma Skills — study lead, not yet transcribed",
    links: [{ label: "Tirikoti Family hosho and ngoma lessons", href: SOURCE_URLS.tirikotiHoshoNgoma }],
    note:
      "Study lead only: the Tirikoti Family hosho and ngoma lessons have not been transcribed into this app. mbira.online writes “ngoma”. A related YouTube description has been noted as writing “ngoni”; that spelling difference is recorded here rather than silently corrected.",
  },
];

export const ABOUT_COPY = {
  title: "Mbira Bliss",
  subtitle: "Honoring the Ancestors",
  dedication:
    "Special thanks to the ancestors who made this music (vadzimu), the people of Zimbabwe, and Zimbabwean mbira musicians and lineage holders; to Mbira dzeNharira, founded and led by Tendayi “Samaita” Gahamadze, and Nyamasvisva (Nyamasvisva MaAfrica; The Herald prints Tichaona “Nyamasvisva” MaAfrica); to Zimbabwean teachers, scholars, and oral archives; and to Andy Fowler and Mbira Magic (mbira.online) and Stefan Franke / Sympathetic Resonances (sympathetic-resonances.org) for compiling source material and for the inspiration of a digital mbira.",
  paragraphs: [
    "Mbira Bliss is a personal learning and listening instrument built to help study Shona mbira dzavadzimu tunings, patterns, and interplay. It was created with deep respect for the living musicians, teachers, elders, and traditions of Zimbabwe. It is meant as a study companion, never a replacement for real instruments, gwenyambira teachers, or community gatherings.",
    "Most built-in songs are algorithmic chord-progression patterns, not note-for-note master transcriptions. Only the songs marked exact or audio-analyzed come directly from published transcriptions or recordings.",
    "If a credit, link, tuning note, or transcription should be corrected, expanded, or removed, please reach out by opening an issue. Musicians, teachers, transcribers, and listeners are warmly invited to help keep this record honest.",
  ],
} as const;

export const FOOTER_LINKS: SourceLink[] = [
  { label: "Mbira Magic (mbira.online)", href: SOURCE_URLS.mbiraOnline },
  { label: "Sympathetic Resonances", href: SOURCE_URLS.sympatheticResonances },
  { label: "VCSL (CC0)", href: SOURCE_URLS.vcsl },
  { label: "FreePats (CC0)", href: SOURCE_URLS.freepats },
];

export function songProvenanceById(songId: string): SongProvenance | undefined {
  return SONG_PROVENANCE.find((song) => song.id === songId);
}

export const ABOUT_OPEN_EVENT = "mbira-open-about-sources";

export function requestOpenAboutSources(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(ABOUT_OPEN_EVENT));
}
