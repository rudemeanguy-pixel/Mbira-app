/** One-tap mix clips. Launching a clip keeps the live root and, when a song is already playing, the groove. */

export interface ClipSetup {
  id: string;
  label: string;
  songId: string;
  tuningId: string;
  artistStyle: string;
  density: "sparse" | "medium" | "dense";
  highLines: boolean;
  color: string;
}

export const FACTORY_CLIPS: ClipSetup[] = [
  { id: "nhema3", label: "Nhemamusasa 3", songId: "nhemamusasa3", tuningId: "gandanga", artistStyle: "forward_kwenda", density: "sparse", highLines: false, color: "#c8a84b" },
  { id: "nhema-yepasi", label: "Nhema Yepasi", songId: "nhemamusasayepasi", tuningId: "nyamaropa", artistStyle: "forward_kwenda", density: "medium", highLines: false, color: "#e8c84b" },
  { id: "karigamombe", label: "Karigamombe", songId: "karigamombe", tuningId: "nyamaropa", artistStyle: "musekiwa_chingodza", density: "medium", highLines: true, color: "#4bc8a8" },
  { id: "dande", label: "Dande", songId: "dande", tuningId: "nyamaropa", artistStyle: "musekiwa_chingodza", density: "medium", highLines: true, color: "#4b8ac8" },
  { id: "bukatiende", label: "Bukatiende", songId: "bukatiende", tuningId: "nyamaropa", artistStyle: "garikayi_tirikoti", density: "dense", highLines: true, color: "#c84b4b" },
  { id: "mahororo", label: "Mahororo", songId: "mahororo", tuningId: "nyamaropa", artistStyle: "nyamasvisva", density: "medium", highLines: true, color: "#8a4bc8" },
  { id: "mbavarira", label: "Mbavarira", songId: "mbavarira", tuningId: "gandanga", artistStyle: "chris_berry", density: "dense", highLines: true, color: "#4bc84b" },
];

export const CLIP_STORAGE_KEY = "mbira-app.clipSetups.v1";
export const VARIATION_NOTES_KEY = "mbira-app.variationNotes.v1";

export function loadLocalNotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(VARIATION_NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "string") out[key] = value.slice(0, 400);
    }
    return out;
  } catch {
    return {};
  }
}

export function saveLocalNote(id: string, note: string): Record<string, string> {
  const next = { ...loadLocalNotes(), [id]: note.slice(0, 400) };
  localStorage.setItem(VARIATION_NOTES_KEY, JSON.stringify(next));
  return next;
}
