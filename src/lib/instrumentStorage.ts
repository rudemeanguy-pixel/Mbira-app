import { useEffect, useRef } from "react";

/** Bump when the persisted shape changes incompatibly. Old keys are ignored. */
export const INSTRUMENT_STATE_VERSION = 1;

export type InstrumentStorageId =
  | "mbira"
  | "njari"
  | "matepe"
  | "nyunga-nyunga"
  | "ngoni"
  | "electric-mbira";

export const ACTIVE_INSTRUMENT_STORAGE_KEY = `mbira-app.activeInstrument.v${INSTRUMENT_STATE_VERSION}`;

const PERSIST_DEBOUNCE_MS = 180;

export function instrumentStateKey(id: InstrumentStorageId): string {
  return `mbira-app.instrument.${id}.v${INSTRUMENT_STATE_VERSION}`;
}

export function readStorageJson(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null || raw.trim() === "") return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function writeStorageJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode / quota: keep the in-memory session working.
  }
}

export function clearStorageKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function loadInstrumentState<T>(
  id: InstrumentStorageId,
  fallback: T,
  sanitize: (raw: unknown) => T
): T {
  const raw = readStorageJson(instrumentStateKey(id));
  if (raw == null) return fallback;
  try {
    return sanitize(raw);
  } catch {
    return fallback;
  }
}

export function saveInstrumentState(id: InstrumentStorageId, value: unknown): void {
  writeStorageJson(instrumentStateKey(id), value);
}

export function clearInstrumentState(id: InstrumentStorageId): void {
  clearStorageKey(instrumentStateKey(id));
}

export function loadActiveInstrument<T extends string>(allowed: readonly T[], fallback: T): T {
  const raw = readStorageJson(ACTIVE_INSTRUMENT_STORAGE_KEY);
  if (typeof raw === "string" && (allowed as readonly string[]).includes(raw)) {
    return raw as T;
  }
  return fallback;
}

export function saveActiveInstrument(id: string): void {
  writeStorageJson(ACTIVE_INSTRUMENT_STORAGE_KEY, id);
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function asString(value: unknown, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

export function asNumber(value: unknown, fallback: number, min?: number, max?: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  let next = n;
  if (min != null) next = Math.max(min, next);
  if (max != null) next = Math.min(max, next);
  return next;
}

export function asEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export function asId(value: unknown, allowed: readonly string[], fallback: string): string {
  return typeof value === "string" && allowed.includes(value) ? value : fallback;
}

/**
 * Debounced localStorage write. Flushes on unmount / page hide so a tab switch
 * never drops the last mix change, and skips identical payloads to avoid jank.
 */
export function useDebouncedInstrumentPersist(id: InstrumentStorageId, snapshot: unknown): void {
  const json = JSON.stringify(snapshot);
  const jsonRef = useRef(json);
  jsonRef.current = json;
  const lastWrittenRef = useRef<string | null>(null);

  useEffect(() => {
    const flush = () => {
      const next = jsonRef.current;
      if (lastWrittenRef.current === next) return;
      saveInstrumentState(id, JSON.parse(next) as unknown);
      lastWrittenRef.current = next;
    };
    const timer = window.setTimeout(flush, PERSIST_DEBOUNCE_MS);
    const onHide = () => flush();
    window.addEventListener("pagehide", onHide);
    window.addEventListener("beforeunload", onHide);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("beforeunload", onHide);
      flush();
    };
  }, [id, json]);
}
