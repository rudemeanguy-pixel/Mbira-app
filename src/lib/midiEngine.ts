/**
 * Web MIDI helpers for Playable Mbira.
 * Pure mapping / parsing lives here so it can be tested without a browser.
 * The access wrapper never throws when Web MIDI is missing (iOS Safari and others).
 */

export type MidiMapMode = "pitch" | "compact";
export type MbiraManual = "left-lower" | "left-upper" | "right";

export interface MappableTine {
  id: string;
  /** Nearest concert-pitch MIDI note (A=440), matching the on-screen note name. */
  midi: number;
  manual?: MbiraManual;
}

export interface ConcertMidiInput {
  /** Root note from the mbira root table, before the tuning's octave offset. */
  rootMidi: number;
  octaveOffset?: number;
  cents: readonly number[];
  etSemitones: readonly number[];
  /** Measured tunings (Māhealani Gandanga) always use cents and add +3.1 cents. */
  measured?: boolean;
  degree: number;
  octave: number;
  useTraditionalCents: boolean;
}

/** First key of 22-Key Compact MIDI: C3. */
export const COMPACT_MIDI_START = 48;
/** On-screen MIDI Keyboard span: C3 through C5 (25 notes, a compact 25-key board). */
export const MIDI_STRIP_START = 48;
export const MIDI_STRIP_END = 72;

const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"] as const;

const COMPACT_LOWER_LEFT = ["B7", "B6", "B5", "B4", "B3", "B2", "B1"] as const;
const COMPACT_UPPER_LEFT = ["L8", "L7", "L6", "L5", "L4", "L3", "L2", "L1"] as const;
const COMPACT_RIGHT = ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10", "R11", "R12", "R13"] as const;

const COMPUTER_KEY_TO_MIDI: Record<string, number> = {
  a: 48,
  w: 49,
  s: 50,
  e: 51,
  d: 52,
  f: 53,
  t: 54,
  g: 55,
  y: 56,
  h: 57,
  u: 58,
  j: 59,
  k: 60,
  o: 61,
  l: 62,
  p: 63,
  ";": 64,
  "'": 65,
  "]": 66,
  z: 67,
  x: 68,
  c: 69,
  v: 70,
  b: 71,
  n: 72,
};

export interface MidiPortInfo {
  id: string;
  name: string;
  manufacturer: string;
  type: "input" | "output";
  state: string;
}

export interface MidiEngineSnapshot {
  supported: boolean;
  connected: boolean;
  error: string | null;
  inputs: MidiPortInfo[];
  outputs: MidiPortInfo[];
}

export type ParsedMidi =
  | { kind: "note-on"; channel: number; note: number; velocity: number }
  | { kind: "note-off"; channel: number; note: number; velocity: number }
  | { kind: "sustain"; channel: number; down: boolean }
  | { kind: "all-notes-off"; channel: number }
  | { kind: "ignored" };

export interface MidiInputEvent {
  portId: string;
  portName: string;
  message: ParsedMidi;
}

export interface MidiPortLike {
  id: string;
  name?: string;
  manufacturer?: string;
  type?: string;
  state?: string;
  connection?: string;
  onmidimessage?: ((event: { data?: ArrayLike<number> | null }) => void) | null;
  onstatechange?: ((event: unknown) => void) | null;
  send?: (data: number[] | Uint8Array, timestamp?: number) => void;
}

export interface MidiPortMapLike {
  forEach?: (fn: (port: MidiPortLike, key: string) => void) => void;
  values?: () => Iterable<MidiPortLike>;
}

export interface MidiAccessLike {
  inputs: MidiPortMapLike;
  outputs: MidiPortMapLike;
  onstatechange: ((event: unknown) => void) | null;
}

type MidiInHandler = (event: MidiInputEvent) => void;
type StateHandler = (snapshot: MidiEngineSnapshot) => void;

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function midiNoteName(note: number): string {
  const rounded = Math.round(note);
  const pc = ((rounded % 12) + 12) % 12;
  const oct = Math.floor(rounded / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function formatMidiReadout(note: number, tineId: string | null, velocity: number): string {
  const vel = clampInt(velocity, 0, 127);
  const name = midiNoteName(note);
  const target = tineId ?? "—";
  return `${name} (${Math.round(note)}) → ${target} · vel ${vel}`;
}

/** 0–127 velocity to a 0–1 pluck intensity. 0 is silent. */
export function velocityToIntensity(velocity: number): number {
  if (!Number.isFinite(velocity) || velocity <= 0) return 0;
  const v = Math.max(0, Math.min(127, velocity));
  return v / 127;
}

/**
 * Nearest concert MIDI note for a tine.
 * Matches PlayableMbira `computeFrequency` note names (A=440, before reference-pitch scaling).
 */
export function concertNearestMidi(input: ConcertMidiInput): number {
  const rootMidi = (input.rootMidi ?? 55) + (input.octaveOffset ?? 0) * 12;
  const rootFreq = 440 * Math.pow(2, (rootMidi - 69) / 12);
  const degree = input.degree;
  const et = input.etSemitones[degree] ?? 0;
  const cents = input.cents[degree] ?? et * 100;
  const useCents = input.useTraditionalCents || !!input.measured;
  const centsVal = (useCents ? cents : et * 100) + (input.measured ? 3.1 : 0);
  const totalCents = centsVal + input.octave * 1200;
  const concertFreq = rootFreq * Math.pow(2, totalCents / 1200);
  if (!(concertFreq > 0)) return rootMidi;
  return Math.round(69 + 12 * Math.log2(concertFreq / 440));
}

export function isBlackMidiKey(note: number): boolean {
  const pc = ((Math.round(note) % 12) + 12) % 12;
  return pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
}

/**
 * 22–25 consecutive keys from C3, in manual order:
 * lower-left (outer to center), upper-left (outer to center), right (center to outer).
 * R9–R13 follow R8 when those high nhetete tines are on the board.
 * L8 leads the upper-left manual when the 28-key learning board is selected.
 * The extra low bass key B2x is appended after the right manual when that tine is on.
 */
export function compactIdsForTines(tines: readonly MappableTine[], includeExtraBass: boolean): string[] {
  const present = new Set(tines.map((tine) => tine.id));
  const lower = COMPACT_LOWER_LEFT.filter((id) => present.has(id));
  const upper = COMPACT_UPPER_LEFT.filter((id) => present.has(id));
  const right = COMPACT_RIGHT.filter((id) => present.has(id));
  const mismatch = tines.some((tine) => {
    if (!tine.manual) return false;
    if ((lower as readonly string[]).includes(tine.id) && tine.manual !== "left-lower") return true;
    if ((upper as readonly string[]).includes(tine.id) && tine.manual !== "left-upper") return true;
    if ((right as readonly string[]).includes(tine.id) && tine.manual !== "right") return true;
    return false;
  });
  if (mismatch || lower.length + upper.length + right.length === 0) {
    const rank: Record<string, number> = { "left-lower": 0, "left-upper": 1, right: 2 };
    return [...tines]
      .sort((a, b) => (rank[a.manual ?? "right"] ?? 9) - (rank[b.manual ?? "right"] ?? 9))
      .map((tine) => tine.id);
  }
  const known = new Set<string>([...lower, ...upper, ...right]);
  const order: string[] = [...lower, ...upper, ...right];
  if (includeExtraBass && present.has("B2x")) order.push("B2x");
  for (const tine of tines) {
    if (!known.has(tine.id) && tine.id !== "B2x") order.push(tine.id);
  }
  return order;
}

/** Closest tine by absolute MIDI distance. Ties keep the earlier tine in the list. */
export function mapPitchMatch(note: number, tines: readonly MappableTine[]): MappableTine | null {
  if (!Number.isFinite(note) || tines.length === 0) return null;
  const target = Math.round(note);
  let best: MappableTine | null = null;
  let bestDist = Infinity;
  for (const tine of tines) {
    if (!Number.isFinite(tine.midi)) continue;
    const dist = Math.abs(tine.midi - target);
    if (dist < bestDist) {
      best = tine;
      bestDist = dist;
    }
  }
  return best;
}

export function mapCompactNote(
  note: number,
  orderedTineIds: readonly string[],
  start: number = COMPACT_MIDI_START
): string | null {
  if (!Number.isFinite(note) || orderedTineIds.length === 0) return null;
  const index = Math.round(note) - start;
  if (index < 0 || index >= orderedTineIds.length) return null;
  return orderedTineIds[index] ?? null;
}

export function mapMidiToTine(
  note: number,
  tines: readonly MappableTine[],
  mode: MidiMapMode,
  compactIds: readonly string[]
): MappableTine | null {
  if (mode === "compact") {
    const id = mapCompactNote(note, compactIds);
    if (!id) return null;
    return tines.find((tine) => tine.id === id) ?? { id, midi: note };
  }
  return mapPitchMatch(note, tines);
}

/** Computer keys for the focused on-screen MIDI Keyboard (C3–C5). */
export function computerKeyToMidi(key: string): number | null {
  if (!key) return null;
  const lookup = key.length === 1 ? key.toLowerCase() : key;
  const note = COMPUTER_KEY_TO_MIDI[lookup];
  return note === undefined ? null : note;
}

export function parseMidiMessage(data: ArrayLike<number> | null | undefined): ParsedMidi {
  if (!data || data.length < 1) return { kind: "ignored" };
  const status = data[0] ?? 0;
  if (status < 0x80 || status >= 0xf0) return { kind: "ignored" };
  const command = status & 0xf0;
  const channel = status & 0x0f;
  if (command === 0x80 || command === 0x90) {
    if (data.length < 3) return { kind: "ignored" };
    const note = data[1] ?? 0;
    const velocity = data[2] ?? 0;
    if (note < 0 || note > 127) return { kind: "ignored" };
    if (command === 0x80 || velocity <= 0) {
      return { kind: "note-off", channel, note, velocity: Math.max(0, velocity) };
    }
    return { kind: "note-on", channel, note, velocity: Math.min(127, velocity) };
  }
  if (command === 0xb0) {
    if (data.length < 3) return { kind: "ignored" };
    const cc = data[1] ?? 0;
    const value = data[2] ?? 0;
    if (cc === 64) return { kind: "sustain", channel, down: value >= 64 };
    if (cc === 120 || cc === 123) return { kind: "all-notes-off", channel };
    return { kind: "ignored" };
  }
  return { kind: "ignored" };
}

/**
 * Tracks held keys, the sustain pedal, and All Notes Off.
 * A note-off while sustain is down does not release until the pedal comes up.
 */
export class SustainTracker {
  private readonly down = new Set<number>();
  private readonly waiting = new Set<number>();
  private sustain = false;

  get sustainDown(): boolean {
    return this.sustain;
  }

  noteOn(note: number): void {
    this.down.add(note);
    this.waiting.delete(note);
  }

  /** Returns true when the note should release immediately. */
  noteOff(note: number): boolean {
    this.down.delete(note);
    if (this.sustain) {
      this.waiting.add(note);
      return false;
    }
    this.waiting.delete(note);
    return true;
  }

  /** Pedal edge. Returns notes that were waiting and should now release. */
  setSustain(down: boolean): number[] {
    this.sustain = down;
    if (down) return [];
    const released = [...this.waiting];
    this.waiting.clear();
    return released;
  }

  allNotesOff(): number[] {
    const notes = new Set<number>([...this.down, ...this.waiting]);
    this.down.clear();
    this.waiting.clear();
    return [...notes];
  }

  clear(): void {
    this.down.clear();
    this.waiting.clear();
    this.sustain = false;
  }
}

function forEachPort(collection: MidiPortMapLike | null | undefined, fn: (port: MidiPortLike) => void): void {
  if (!collection) return;
  if (typeof collection.forEach === "function") {
    collection.forEach((port) => {
      if (port) fn(port);
    });
    return;
  }
  if (typeof collection.values === "function") {
    for (const port of collection.values()) {
      if (port) fn(port);
    }
  }
}

function portInfo(port: MidiPortLike, type: "input" | "output"): MidiPortInfo | null {
  const id = String(port.id ?? "").trim();
  if (!id) return null;
  const state = port.state || "connected";
  if (state === "disconnected") return null;
  return {
    id,
    name: (port.name ?? "").trim() || (type === "input" ? "MIDI Input" : "MIDI Output"),
    manufacturer: (port.manufacturer ?? "").trim(),
    type,
    state,
  };
}

function unavailableMessage(): string {
  return "Web MIDI is not available in this browser. Use the on-screen MIDI Keyboard, or Chrome or Edge on a computer.";
}

export function webMidiSupported(
  nav: (Navigator & { requestMIDIAccess?: unknown }) | undefined | null = typeof navigator === "undefined"
    ? undefined
    : navigator
): boolean {
  return !!nav && typeof nav.requestMIDIAccess === "function";
}

async function defaultRequestAccess(): Promise<MidiAccessLike> {
  const nav = navigator as Navigator & {
    requestMIDIAccess?: (options?: { sysex?: boolean }) => Promise<MidiAccessLike>;
  };
  if (typeof nav.requestMIDIAccess !== "function") {
    throw new Error("unavailable");
  }
  try {
    return (await nav.requestMIDIAccess({ sysex: false })) as unknown as MidiAccessLike;
  } catch (error) {
    const name = error && typeof error === "object" && "name" in error ? String((error as { name: unknown }).name) : "";
    if (name === "TypeError") return (await nav.requestMIDIAccess()) as unknown as MidiAccessLike;
    throw error;
  }
}

function errorText(error: unknown): string {
  const name = error && typeof error === "object" && "name" in error ? String((error as { name: unknown }).name) : "";
  if (name === "SecurityError" || name === "NotAllowedError") {
    return "MIDI permission was blocked. Allow MIDI access and press Connect MIDI again.";
  }
  return "Could not open MIDI. Check the keyboard and press Connect MIDI again.";
}

export interface MidiEngine {
  snapshot(): MidiEngineSnapshot;
  connect(): Promise<MidiEngineSnapshot>;
  subscribe(handler: MidiInHandler): () => void;
  subscribeState(handler: StateHandler): () => void;
  setInputFilter(id: string): void;
  setOutput(id: string | null): void;
  noteOn(note: number, velocity: number, channel?: number): void;
  noteOff(note: number, channel?: number): void;
  silence(): void;
  dispose(): void;
}

export interface MidiEngineOptions {
  /**
   * Injected accessor. Pass `null` to simulate a browser without Web MIDI.
   * Omit to use `navigator.requestMIDIAccess`.
   */
  requestAccess?: (() => Promise<MidiAccessLike>) | null;
}

export function createMidiEngine(options?: MidiEngineOptions): MidiEngine {
  const injected = options !== undefined && "requestAccess" in options;
  const supported = injected ? typeof options?.requestAccess === "function" : webMidiSupported();
  const requestAccess = injected ? (options?.requestAccess ?? null) : supported ? defaultRequestAccess : null;

  let access: MidiAccessLike | null = null;
  let connected = false;
  let error: string | null = supported ? null : unavailableMessage();
  let inputFilter = "all";
  let outputId: string | null = null;
  let disposed = false;
  const inputHandlers = new Map<string, (event: { data?: ArrayLike<number> | null }) => void>();
  const sounding = new Set<number>();
  const listeners = new Set<MidiInHandler>();
  const stateListeners = new Set<StateHandler>();

  const list = (type: "input" | "output"): MidiPortInfo[] => {
    if (!access) return [];
    const found: MidiPortInfo[] = [];
    forEachPort(type === "input" ? access.inputs : access.outputs, (port) => {
      const info = portInfo(port, type);
      if (info) found.push(info);
    });
    found.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    return found;
  };

  const snapshot = (): MidiEngineSnapshot => ({
    supported,
    connected,
    error,
    inputs: list("input"),
    outputs: list("output"),
  });

  const publish = () => {
    if (disposed) return;
    const next = snapshot();
    for (const listener of stateListeners) listener(next);
  };

  const bindInputs = () => {
    if (!access) return;
    const seen = new Set<string>();
    forEachPort(access.inputs, (port) => {
      const info = portInfo(port, "input");
      if (!info) return;
      seen.add(info.id);
      const handler = (event: { data?: ArrayLike<number> | null }) => {
        if (inputFilter !== "all" && info.id !== inputFilter) return;
        const message = parseMidiMessage(event?.data);
        if (message.kind === "ignored") return;
        const payload: MidiInputEvent = { portId: info.id, portName: info.name, message };
        for (const listener of listeners) listener(payload);
      };
      inputHandlers.set(info.id, handler);
      port.onmidimessage = handler;
      port.onstatechange = () => publish();
    });
    for (const id of [...inputHandlers.keys()]) {
      if (!seen.has(id)) inputHandlers.delete(id);
    }
    forEachPort(access.outputs, (port) => {
      port.onstatechange = () => publish();
    });
  };

  const findOutput = (): MidiPortLike | null => {
    if (!access || !outputId) return null;
    let found: MidiPortLike | null = null;
    forEachPort(access.outputs, (port) => {
      if (port.id === outputId && port.state !== "disconnected") found = port;
    });
    return found;
  };

  const send = (bytes: number[]) => {
    const port = findOutput();
    if (!port || typeof port.send !== "function") return;
    try {
      port.send(bytes);
    } catch {
      // A disconnected port or a rejected send should not break plucking.
    }
  };

  const engine: MidiEngine = {
    snapshot,
    async connect() {
      if (disposed) return snapshot();
      if (!supported || !requestAccess) {
        connected = false;
        error = unavailableMessage();
        publish();
        return snapshot();
      }
      try {
        const next = await requestAccess();
        if (disposed) return snapshot();
        access = next;
        connected = true;
        error = null;
        access.onstatechange = () => {
          bindInputs();
          publish();
        };
        bindInputs();
        publish();
      } catch (caught) {
        if (disposed) return snapshot();
        connected = false;
        access = null;
        error = errorText(caught);
        publish();
      }
      return snapshot();
    },
    subscribe(handler) {
      listeners.add(handler);
      return () => listeners.delete(handler);
    },
    subscribeState(handler) {
      stateListeners.add(handler);
      return () => stateListeners.delete(handler);
    },
    setInputFilter(id: string) {
      inputFilter = !id || id === "all" ? "all" : id;
    },
    setOutput(id: string | null) {
      outputId = id && id.trim() ? id : null;
      if (!outputId) {
        sounding.clear();
      }
    },
    noteOn(note: number, velocity: number, channel = 0) {
      const n = clampInt(note, 0, 127);
      const v = clampInt(velocity, 0, 127);
      const ch = clampInt(channel, 0, 15);
      if (v <= 0) {
        engine.noteOff(n, ch);
        return;
      }
      const key = ch * 128 + n;
      if (sounding.has(key)) send([0x80 | ch, n, 0]);
      send([0x90 | ch, n, v]);
      sounding.add(key);
    },
    noteOff(note: number, channel = 0) {
      const n = clampInt(note, 0, 127);
      const ch = clampInt(channel, 0, 15);
      send([0x80 | ch, n, 0]);
      sounding.delete(ch * 128 + n);
    },
    silence() {
      send([0xb0, 123, 0]);
      send([0xb0, 120, 0]);
      for (const key of [...sounding]) {
        const ch = Math.floor(key / 128);
        const note = key % 128;
        send([0x80 | ch, note, 0]);
      }
      sounding.clear();
    },
    dispose() {
      disposed = true;
      if (access) access.onstatechange = null;
      if (access) {
        forEachPort(access.inputs, (port) => {
          port.onmidimessage = null;
          port.onstatechange = null;
        });
        forEachPort(access.outputs, (port) => {
          port.onstatechange = null;
        });
      }
      try {
        engine.silence();
      } catch {
        // ignore
      }
      listeners.clear();
      stateListeners.clear();
      inputHandlers.clear();
      access = null;
      connected = false;
    },
  };

  return engine;
}
