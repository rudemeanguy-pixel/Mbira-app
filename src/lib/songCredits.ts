import { CHEMUTENGURE_META } from "../audio/chemutengure.ts";

/** Song labels already shown in Playable Mbira. */
export const SONG_CREDIT_LABELS: Record<string, string> = {
  bangiza: "Bangiza",
  nhemamusasa: "Nhemamusasa (Exact)",
  nhemamusasa2: "Nhemamusasa 2 (Exact)",
  nhemamusasa3: "Nhemamusasa 3 (Exact)",
  nyamaropa: "Nyamaropa",
  karigamombe: "Karigamombe",
  mahororo: "Mahororo",
  chaminuka: "Chaminuka ndi Mambo",
  chakwi: "Chakwi",
  mbavarira: "Mbavarira (Mavembe)",
  taireva: "Taireva",
  nyamamusango: "Nyamamusango",
  marenje: "Marenje / Nemakonde",
  dande: "Dande",
  bukatiende: "Bukatiende (Exact)",
  shumba: "Shumba",
  mbavarira_mahealani: "Mbavarira (Māhealani Uchiyama)",
  chipembere: "Chipembere",
  nhimutimu: "Nhimutimu",
  karimugomba: "Karimugomba",
  shumbayemukwasha: "Shumba Yemukwasha",
  guruswa: "Guruswa",
  nhemamusasayepasi: "Nhemamusasa Yepasi",
  chemutengure: "Chemutengure",
};

/**
 * Lesson-version master lists catalogued from public mbira.online pages.
 * Copied from Playable Mbira Credits & Study Notes — no invented names.
 */
const SONG_STUDY_NOTES: Record<string, { masters: string; note?: string }> = {
  bangiza: { masters: "Ambuya Tembo, Bezil Makombe, Chartwell Dutiro, Forward Kwenda, Gift Mugwidi, Leonard Chiyanike, Muda Magaya, Nyamasvisva, Tute Chigamba, William Chitauro +7 more" },
  nhemamusasa: { masters: "Ambuya Tembo, Bezil Makombe, Forward Kwenda, Muda Magaya, Leonard Chiyanike, Ronald Musekiwa +9 more" },
  nhemamusasa2: { masters: "Ambuya Tembo, Bezil Makombe, Forward Kwenda, Muda Magaya, Leonard Chiyanike, Ronald Musekiwa +9 more", note: "Exact transcription: Paul Berliner" },
  nhemamusasa3: { masters: "Ambuya Tembo, Bezil Makombe, Forward Kwenda, Muda Magaya, Leonard Chiyanike, Ronald Musekiwa +9 more", note: "Exact transcription: Paul Berliner" },
  nyamaropa: { masters: "Bezil Makombe, Forward Kwenda, Nyamasvisva, William Chitauro" },
  karigamombe: { masters: "Gift Mugwidi, Simboti" },
  mahororo: { masters: "Ambuya Tembo, Forward Kwenda, Pasivillias Tandi, Caution Shonhai, William Chitauro" },
  chaminuka: { masters: "Ambuya Tembo, Nyamasvisva, Tute Chigamba" },
  chakwi: { masters: "Bezil Makombe, Forward Kwenda, Fungai Gahadzikwa, Leonard Chiyanike, Ronald Musekiwa, Simboti, William Chitauro, Japhet Matamba" },
  mbavarira: { masters: "Forward Kwenda, Josephat Mandaza, Pasivillias Tandi, Ronald Musekiwa, Tute Chigamba" },
  taireva: { masters: "Chartwell Dutiro, Chiedza Madamombe, Forward Kwenda, James Matanda, Killian Mujuru, Nyamasvisva" },
  nyamamusango: { masters: "Bezil Makombe, Chartwell Dutiro, Leonard Chiyanike, Pasivillias Tandi, Simboti, Tute Chigamba +2 more" },
  marenje: { masters: "Forward Kwenda, Pasivillias Tandi, Caution Shonhai, Ronald Musekiwa, William Chitauro" },
  dande: { masters: "Bezil Makombe, Chartwell Dutiro, Muda Magaya, Nyamasvisva, Simboti, Tute Chigamba, William Chitauro" },
  bukatiende: { masters: "Bezil Makombe, Forward Kwenda, Leonard Chiyanike, Muda Magaya, Pasivillias Tandi, William Chitauro +4 more", note: "Exact transcription: Andy Fowler / Mbira Magic" },
  shumba: { masters: "Bezil Makombe, Forward Kwenda, Andy Fowler, Gift Mugwidi, Nyamasvisva, Tute Chigamba +2 more" },
  chipembere: { masters: "Bezil Makombe, Chartwell Dutiro, Forward Kwenda, Josephat Mandaza, Tute Chigamba, William Chitauro +3 more" },
  nhimutimu: { masters: "Muda Magaya, Samson Bvure, William Chitauro" },
  karimugomba: { masters: "Chartwell Dutiro, Forward Kwenda, Nyamasvisva, William Chitauro" },
  shumbayemukwasha: { masters: "Leonard Chiyanike, Muda Magaya, Tute Chigamba, William Chitauro" },
  guruswa: { masters: "Forward Kwenda" },
  nhemamusasayepasi: { masters: "Muda Magaya" },
  mbavarira_mahealani: { masters: "Māhealani Uchiyama", note: "The Sky That Covers Us All (2013)" },
  chemutengure: { masters: CHEMUTENGURE_META.masters, note: CHEMUTENGURE_META.note },
};

const PROVENANCE_NOTES: Record<string, string> = {
  nhemamusasa: "Exact transcription: Paul Berliner, The Soul of Mbira, via Sympathetic Resonances.",
  nhemamusasa2: "Exact transcription: Paul Berliner, The Soul of Mbira, via Sympathetic Resonances.",
  nhemamusasa3: "Exact transcription: Paul Berliner, The Soul of Mbira, via Sympathetic Resonances.",
  bukatiende: "Exact transcription: Andy Fowler / Mbira Magic, Mbira Song Book 1, via Sympathetic Resonances.",
  mbavarira_mahealani: "Audio-analyzed combined pattern from Māhealani Uchiyama, The Sky That Covers Us All (2013).",
};

export const SHONA_TRADITION_CREDIT = "Shona mbira tradition · About & Sources";

export interface SongFullscreenCredit {
  songId: string;
  title: string;
  people: string | null;
  note: string | null;
  tradition: string;
}

export function songFullscreenCredit(songId: string | undefined | null): SongFullscreenCredit {
  const id = songId && SONG_CREDIT_LABELS[songId] ? songId : "";
  const title = (id && SONG_CREDIT_LABELS[id]) || "Mbira mix";
  const study = id ? SONG_STUDY_NOTES[id] : undefined;
  const provenance = id ? PROVENANCE_NOTES[id] : undefined;
  const people = study?.masters?.trim() || null;
  const note = provenance || study?.note || null;
  return {
    songId: id,
    title,
    people,
    note,
    tradition: SHONA_TRADITION_CREDIT,
  };
}
