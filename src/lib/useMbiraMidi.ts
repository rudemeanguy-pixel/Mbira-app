import { useCallback, useEffect, useRef, useState } from "react";
import {
  type MappableTine,
  type MidiEngineSnapshot,
  type MidiInputEvent,
  type MidiMapMode,
  SustainTracker,
  compactIdsForTines,
  createMidiEngine,
  formatMidiReadout,
  mapMidiToTine,
  velocityToIntensity,
  webMidiSupported,
} from "./midiEngine.ts";

export interface MbiraMidiContext {
  /** Tines on the board MIDI input should play, in any order. */
  tines: readonly MappableTine[];
  includeExtraBass: boolean;
  onPluck: (tineId: string, intensity: number) => void;
  /** Lead-part concert MIDI note for a tine id, used when the sequencer lights that tine. */
  leadMidiForTine: (tineId: string) => number | null;
}

const unsupportedError =
  "Web MIDI is not available in this browser. Use the on-screen MIDI Keyboard, or Chrome or Edge on a computer.";

function initialSnapshot(): MidiEngineSnapshot {
  const supported = webMidiSupported();
  return {
    supported,
    connected: false,
    error: supported ? null : unsupportedError,
    inputs: [],
    outputs: [],
  };
}

export interface MbiraMidiApi {
  open: boolean;
  setOpen: (open: boolean | ((value: boolean) => boolean)) => void;
  snapshot: MidiEngineSnapshot;
  readout: string;
  stripNote: number | null;
  mappingMode: MidiMapMode;
  setMappingMode: (mode: MidiMapMode) => void;
  midiOut: boolean;
  setMidiOut: (on: boolean) => void;
  inputId: string;
  setInputId: (id: string) => void;
  outputId: string;
  setOutputId: (id: string) => void;
  connect: () => Promise<void>;
  playStrip: (note: number, velocity: number) => void;
}

/**
 * Web MIDI session for one Playable Mbira mount.
 * Device access starts only from `connect` (a user gesture). Nothing here is written to instrument storage.
 */
export function useMbiraMidi(
  getContext: () => MbiraMidiContext,
  leadEmitRef: { current: (tineIds: readonly string[]) => void },
  pulseRef: { current: (note: number, velocity: number) => void }
): MbiraMidiApi {
  const getContextRef = useRef(getContext);
  getContextRef.current = getContext;

  const engineRef = useRef<ReturnType<typeof createMidiEngine> | null>(null);
  const trackerRef = useRef(new SustainTracker());
  const inToOutRef = useRef(new Map<number, number>());
  const holdsRef = useRef(new Map<number, number>());
  const timersRef = useRef(new Map<number, number>());
  const flashTokenRef = useRef(0);
  const handleRef = useRef<(event: MidiInputEvent) => void>(() => {});

  const [open, setOpen] = useState(false);
  const [mappingMode, setMappingMode] = useState<MidiMapMode>("pitch");
  const [midiOut, setMidiOut] = useState(false);
  const [inputId, setInputId] = useState("all");
  const [outputId, setOutputId] = useState("");
  const [readout, setReadout] = useState("Play a key — note, tine, and velocity appear here");
  const [stripNote, setStripNote] = useState<number | null>(null);
  const [snapshot, setSnapshot] = useState<MidiEngineSnapshot>(initialSnapshot);

  const mappingRef = useRef(mappingMode);
  mappingRef.current = mappingMode;
  const midiOutRef = useRef(midiOut);
  midiOutRef.current = midiOut;
  const outputIdRef = useRef(outputId);
  outputIdRef.current = outputId;
  const inputIdRef = useRef(inputId);
  inputIdRef.current = inputId;

  const flash = (note: number) => {
    const token = ++flashTokenRef.current;
    setStripNote(note);
    window.setTimeout(() => {
      if (flashTokenRef.current === token) setStripNote(null);
    }, 220);
  };

  const hold = (note: number) => {
    holdsRef.current.set(note, (holdsRef.current.get(note) ?? 0) + 1);
  };

  const unhold = (note: number) => {
    const next = (holdsRef.current.get(note) ?? 1) - 1;
    if (next <= 0) holdsRef.current.delete(note);
    else holdsRef.current.set(note, next);
  };

  const pulse = (note: number, velocity: number) => {
    const engine = engineRef.current;
    if (!engine || !midiOutRef.current || !outputIdRef.current) return;
    const n = Math.max(0, Math.min(127, Math.round(note)));
    const vel = Math.max(1, Math.min(127, Math.round(velocity)));
    if ((holdsRef.current.get(n) ?? 0) > 0) return;
    engine.noteOn(n, vel);
    const prev = timersRef.current.get(n);
    if (prev !== undefined) window.clearTimeout(prev);
    const timer = window.setTimeout(() => {
      timersRef.current.delete(n);
      if ((holdsRef.current.get(n) ?? 0) > 0) return;
      engine.noteOff(n);
    }, 150);
    timersRef.current.set(n, timer);
  };

  const releaseIncoming = (incoming: number) => {
    const out = inToOutRef.current.get(incoming);
    inToOutRef.current.delete(incoming);
    if (out == null) return;
    unhold(out);
    if ((holdsRef.current.get(out) ?? 0) > 0) return;
    const pending = timersRef.current.get(out);
    if (pending !== undefined) {
      window.clearTimeout(pending);
      timersRef.current.delete(out);
    }
    engineRef.current?.noteOff(out);
  };

  const emitOutForTine = (tine: MappableTine, velocity: number, incoming: number) => {
    if (!midiOutRef.current || !outputIdRef.current) return;
    releaseIncoming(incoming);
    const n = Math.max(0, Math.min(127, Math.round(tine.midi)));
    inToOutRef.current.set(incoming, n);
    hold(n);
    const pending = timersRef.current.get(n);
    if (pending !== undefined) {
      window.clearTimeout(pending);
      timersRef.current.delete(n);
    }
    engineRef.current?.noteOn(n, Math.max(1, Math.min(127, Math.round(velocity))));
  };

  handleRef.current = (event: MidiInputEvent) => {
    const message = event.message;
    if (message.kind === "note-on") {
      trackerRef.current.noteOn(message.note);
      const ctx = getContextRef.current();
      const compactIds = compactIdsForTines(ctx.tines, ctx.includeExtraBass);
      const byId = new Map(ctx.tines.map((tine) => [tine.id, tine]));
      const ordered = compactIds
        .map((id) => byId.get(id))
        .filter((tine): tine is MappableTine => tine !== undefined);
      const mapped = mapMidiToTine(message.note, ordered, mappingRef.current, compactIds);
      setReadout(formatMidiReadout(message.note, mapped?.id ?? null, message.velocity));
      flash(message.note);
      if (!mapped) return;
      const intensity = velocityToIntensity(message.velocity);
      if (intensity <= 0) return;
      ctx.onPluck(mapped.id, intensity);
      emitOutForTine(mapped, message.velocity, message.note);
      return;
    }
    if (message.kind === "note-off") {
      if (trackerRef.current.noteOff(message.note)) releaseIncoming(message.note);
      return;
    }
    if (message.kind === "sustain") {
      const released = trackerRef.current.setSustain(message.down);
      for (const note of released) releaseIncoming(note);
      return;
    }
    if (message.kind === "all-notes-off") {
      const notes = trackerRef.current.allNotesOff();
      for (const note of notes) releaseIncoming(note);
      for (const timer of timersRef.current.values()) window.clearTimeout(timer);
      timersRef.current.clear();
      engineRef.current?.silence();
      setReadout("All notes off");
    }
  };

  leadEmitRef.current = (tineIds: readonly string[]) => {
    const ctx = getContextRef.current();
    const notes = new Set<number>();
    for (const id of tineIds) {
      const midi = ctx.leadMidiForTine(id);
      if (midi == null || !Number.isFinite(midi)) continue;
      notes.add(Math.max(0, Math.min(127, Math.round(midi))));
    }
    for (const note of notes) pulse(note, 96);
  };
  pulseRef.current = pulse;

  useEffect(() => {
    const engine = createMidiEngine();
    engineRef.current = engine;
    engine.setInputFilter(inputIdRef.current);
    engine.setOutput(outputIdRef.current || null);
    const offState = engine.subscribeState(setSnapshot);
    const offMsg = engine.subscribe((event) => handleRef.current(event));
    setSnapshot(engine.snapshot());
    return () => {
      offState();
      offMsg();
      for (const timer of timersRef.current.values()) window.clearTimeout(timer);
      timersRef.current.clear();
      trackerRef.current.clear();
      inToOutRef.current.clear();
      holdsRef.current.clear();
      engine.dispose();
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setInputFilter(inputId);
  }, [inputId]);

  useEffect(() => {
    engineRef.current?.setOutput(outputId || null);
  }, [outputId]);

  const connect = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    const next = await engine.connect();
    setSnapshot(next);
  }, []);

  const playStrip = useCallback((note: number, velocity: number) => {
    const rounded = Math.max(0, Math.min(127, Math.round(note)));
    const vel = Math.max(1, Math.min(127, Math.round(velocity)));
    handleRef.current({
      portId: "screen",
      portName: "MIDI Keyboard",
      message: { kind: "note-on", channel: 0, note: rounded, velocity: vel },
    });
    window.setTimeout(() => {
      handleRef.current({
        portId: "screen",
        portName: "MIDI Keyboard",
        message: { kind: "note-off", channel: 0, note: rounded, velocity: 0 },
      });
    }, 140);
  }, []);

  return {
    open,
    setOpen,
    snapshot,
    readout,
    stripNote,
    mappingMode,
    setMappingMode,
    midiOut,
    setMidiOut,
    inputId,
    setInputId,
    outputId,
    setOutputId,
    connect,
    playStrip,
  };
}
