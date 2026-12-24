/**
 * v5.6 focuses on mbira dzavadzimu. Old bookmarks and saved ids for the other
 * mbira types (Njari, Matepe, Nyunga Nyunga) and for Ngoni and Electric Mbira
 * open Playable Mbira instead of a blank page.
 */

export const APP_INSTRUMENT_ID = "mbira" as const;

export const RETIRED_INSTRUMENT_HASHES = [
  "njari",
  "matepe",
  "nyunga-nyunga",
  "ngoni",
  "electric-mbira",
] as const;

export type RetiredInstrumentHash = (typeof RETIRED_INSTRUMENT_HASHES)[number];

export function hashInstrumentId(hash: string): string {
  return hash.replace(/^#/, "").split("?")[0].trim().toLowerCase();
}

export function isRetiredInstrumentHash(hash: string): boolean {
  const id = hashInstrumentId(hash);
  return (RETIRED_INSTRUMENT_HASHES as readonly string[]).includes(id);
}

/** Always resolves to Mbira. Retired hashes and unknown ids fall back safely. */
export function resolveMbiraOnlyInstrument(_hash?: string | null, _stored?: string | null): typeof APP_INSTRUMENT_ID {
  return APP_INSTRUMENT_ID;
}
