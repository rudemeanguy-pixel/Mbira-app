import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type MappableTine,
  type MbiraManual,
  type MidiAccessLike,
  type MidiPortLike,
  SustainTracker,
  compactIdsForTines,
  computerKeyToMidi,
  concertNearestMidi,
  createMidiEngine,
  formatMidiReadout,
  mapCompactNote,
  mapMidiToTine,
  mapPitchMatch,
  midiNoteName,
  parseMidiMessage,
  velocityToIntensity,
} from "./midiEngine.ts";

interface TuningPitch {
  id: string;
  cents: number[];
  etSemitones: number[];
  octaveOffset: number;
  measured?: boolean;
}

interface KeyPitch {
  id: string;
  manual: MbiraManual;
  degree: number;
  octave: number;
}

const ROOT: Record<string, number> = {
  C: 48,
  "C#": 49,
  D: 50,
  Eb: 51,
  E: 40,
  F: 41,
  "F#": 42,
  G: 43,
  "G#": 44,
  A: 45,
  Bb: 46,
  B: 47,
};

const TUNINGS: Record<string, TuningPitch> = {
  nyamaropa: {
    id: "nyamaropa",
    cents: [0, 162, 343, 516, 684, 852, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    octaveOffset: 0,
  },
  dambatsoko: {
    id: "dambatsoko",
    cents: [0, 168, 352, 516, 690, 864, 1088],
    etSemitones: [0, 2, 4, 5, 7, 9, 11],
    octaveOffset: 0,
  },
  gandanga: {
    id: "gandanga",
    cents: [0, 121, 297, 456, 652, 777, 953],
    etSemitones: [0, 1, 3, 5, 7, 8, 10],
    octaveOffset: 0,
  },
  gandanga_mahealani: {
    id: "gandanga_mahealani",
    cents: [0, 110, 300, 512, 670, 808, 990],
    etSemitones: [0, 1, 3, 5, 7, 8, 10],
    octaveOffset: 0,
    measured: true,
  },
  dongonda: {
    id: "dongonda",
    cents: [0, 162, 343, 516, 684, 852, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    octaveOffset: -1,
  },
};

const KEYS_22: KeyPitch[] = [
  { id: "L7", manual: "left-upper", degree: 1, octave: 2 },
  { id: "L6", manual: "left-upper", degree: 0, octave: 2 },
  { id: "L5", manual: "left-upper", degree: 6, octave: 1 },
  { id: "L4", manual: "left-upper", degree: 5, octave: 1 },
  { id: "L3", manual: "left-upper", degree: 3, octave: 1 },
  { id: "L2", manual: "left-upper", degree: 4, octave: 1 },
  { id: "L1", manual: "left-upper", degree: 0, octave: 1 },
  { id: "B7", manual: "left-lower", degree: 1, octave: 1 },
  { id: "B6", manual: "left-lower", degree: 6, octave: 0 },
  { id: "B5", manual: "left-lower", degree: 5, octave: 0 },
  { id: "B4", manual: "left-lower", degree: 4, octave: 0 },
  { id: "B3", manual: "left-lower", degree: 3, octave: 0 },
  { id: "B2", manual: "left-lower", degree: 2, octave: 0 },
  { id: "B1", manual: "left-lower", degree: 0, octave: 0 },
  { id: "R1", manual: "right", degree: 2, octave: 1 },
  { id: "R2", manual: "right", degree: 0, octave: 2 },
  { id: "R3", manual: "right", degree: 1, octave: 2 },
  { id: "R4", manual: "right", degree: 2, octave: 2 },
  { id: "R5", manual: "right", degree: 3, octave: 2 },
  { id: "R6", manual: "right", degree: 4, octave: 2 },
  { id: "R7", manual: "right", degree: 5, octave: 2 },
  { id: "R8", manual: "right", degree: 6, octave: 2 },
];

const B2X: KeyPitch = { id: "B2x", manual: "left-lower", degree: 1, octave: 0 };

function tinesFor(tuningId: string, root: string, traditional = false, extra = false): MappableTine[] {
  const tuning = TUNINGS[tuningId];
  const specs = extra ? [...KEYS_22, B2X] : KEYS_22;
  const raw = specs.map((spec) => ({
    id: spec.id,
    manual: spec.manual,
    midi: concertNearestMidi({
      rootMidi: ROOT[root] ?? 55,
      octaveOffset: tuning.octaveOffset,
      cents: tuning.cents,
      etSemitones: tuning.etSemitones,
      measured: tuning.measured,
      degree: spec.degree,
      octave: spec.octave,
      useTraditionalCents: traditional,
    }),
  }));
  const ids = compactIdsForTines(raw, extra);
  const byId = new Map(raw.map((tine) => [tine.id, tine]));
  return ids.map((id) => byId.get(id)!);
}

function pitch(tuningId: string, root: string, note: number, extra = false): string | null {
  return mapPitchMatch(note, tinesFor(tuningId, root, false, extra))?.id ?? null;
}

test("concert MIDI follows cents, octaves, and measured offset", () => {
  const base = {
    rootMidi: 69,
    octaveOffset: 0,
    cents: [0, 260, 0, 0, 0, 0, 0],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    degree: 0,
    octave: 0,
    useTraditionalCents: false,
  };
  assert.equal(concertNearestMidi(base), 69);
  assert.equal(concertNearestMidi({ ...base, octave: 1 }), 81);
  assert.equal(concertNearestMidi({ ...base, degree: 1, useTraditionalCents: false }), 71);
  // 260 cents is closer to 3 semitones than to the ET whole step, so the nearest MIDI note moves.
  assert.equal(concertNearestMidi({ ...base, degree: 1, useTraditionalCents: true }), 72);
  assert.equal(
    concertNearestMidi({
      ...base,
      degree: 0,
      cents: [49, 0, 0, 0, 0, 0, 0],
      useTraditionalCents: true,
    }),
    69
  );
  assert.equal(
    concertNearestMidi({
      ...base,
      degree: 0,
      cents: [50, 0, 0, 0, 0, 0, 0],
      useTraditionalCents: true,
    }),
    70
  );
  assert.equal(concertNearestMidi({ ...base, measured: true }), 69);
  assert.equal(midiNoteName(60), "C4");
  assert.equal(midiNoteName(48), "C3");
  assert.equal(midiNoteName(70), "Bb4");
});

test("pitch match follows Gandanga, Nyamaropa, Dambatsoko, Mavembe, and Dongonda", () => {
  assert.equal(pitch("gandanga", "A", 60, true), "R1");
  assert.equal(pitch("gandanga", "A", 45, true), "B1");
  assert.equal(pitch("gandanga", "A", 46, true), "B2x");
  assert.equal(pitch("gandanga", "A", 69, true), "L6");
  assert.equal(pitch("gandanga", "A", 0, true), "B1");
  assert.equal(pitch("gandanga", "A", 127, true), "R8");
  assert.equal(pitch("nyamaropa", "G", 127), "R8");
  // Mavembe uses the Gandanga interval frame.
  assert.equal(pitch("gandanga", "A", 60, true), "R1");

  assert.equal(pitch("nyamaropa", "G", 59), "R1");
  assert.equal(pitch("nyamaropa", "G", 43), "B1");
  assert.notEqual(pitch("nyamaropa", "G", 60), pitch("gandanga", "A", 60));

  assert.equal(pitch("dambatsoko", "E", 56), "R1");
  assert.equal(pitch("dongonda", "G", 47), "R1");
  assert.notEqual(pitch("dongonda", "G", 59), "R1");

  const measured = tinesFor("gandanga_mahealani", "A", true, true);
  assert.equal(mapPitchMatch(60, measured)?.id, "R1");
  assert.equal(measured.find((tine) => tine.id === "B2x")?.midi, 46);
});

test("pitch-match ties keep the earlier manual in compact order", () => {
  const tines = tinesFor("gandanga", "A", false, true);
  const l3 = tines.find((tine) => tine.id === "L3")!;
  const r1 = tines.find((tine) => tine.id === "R1")!;
  assert.equal(Math.abs(l3.midi - 61), Math.abs(r1.midi - 61));
  assert.ok(tines.indexOf(l3) < tines.indexOf(r1));
  assert.equal(mapPitchMatch(61, tines)?.id, "L3");
});

test("22-key compact mapping starts at C3 and reaches every manual", () => {
  const ids22 = compactIdsForTines(tinesFor("nyamaropa", "G"), false);
  assert.equal(ids22.length, 22);
  assert.deepEqual(ids22.slice(0, 7), ["B7", "B6", "B5", "B4", "B3", "B2", "B1"]);
  assert.deepEqual(ids22.slice(7, 14), ["L7", "L6", "L5", "L4", "L3", "L2", "L1"]);
  assert.deepEqual(ids22.slice(14), ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"]);
  assert.equal(mapCompactNote(48, ids22), "B7");
  assert.equal(mapCompactNote(55, ids22), "L7");
  assert.equal(mapCompactNote(62, ids22), "R1");
  assert.equal(mapCompactNote(69, ids22), "R8");
  assert.equal(mapCompactNote(47, ids22), null);
  assert.equal(mapCompactNote(70, ids22), null);

  const ids23 = compactIdsForTines(tinesFor("gandanga", "A", false, true), true);
  assert.equal(ids23.length, 23);
  assert.equal(mapCompactNote(70, ids23), "B2x");
  assert.equal(mapCompactNote(48, ids23), "B7");
  assert.equal(mapMidiToTine(70, tinesFor("gandanga", "A", false, true), "compact", ids23)?.id, "B2x");
  assert.equal(mapMidiToTine(71, tinesFor("gandanga", "A", false, true), "compact", ids23), null);
});

test("24-key compact mapping adds R9 and R10 after R8", () => {
  const keys24 = [
    ...KEYS_22,
    { id: "R9", manual: "right" as const, degree: 0, octave: 3 },
    { id: "R10", manual: "right" as const, degree: 1, octave: 3 },
  ];
  const raw = keys24.map((spec) => ({
    id: spec.id,
    manual: spec.manual,
    midi: concertNearestMidi({
      rootMidi: ROOT.G,
      octaveOffset: 0,
      cents: TUNINGS.nyamaropa.cents,
      etSemitones: TUNINGS.nyamaropa.etSemitones,
      degree: spec.degree,
      octave: spec.octave,
      useTraditionalCents: false,
    }),
  }));
  const ids24 = compactIdsForTines(raw, false);
  assert.equal(ids24.length, 24);
  assert.deepEqual(ids24.slice(14), ["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8", "R9", "R10"]);
  assert.equal(mapCompactNote(69, ids24), "R8");
  assert.equal(mapCompactNote(70, ids24), "R9");
  assert.equal(mapCompactNote(71, ids24), "R10");
  const r9 = raw.find((tine) => tine.id === "R9")!;
  const r2 = raw.find((tine) => tine.id === "R2")!;
  const r10 = raw.find((tine) => tine.id === "R10")!;
  const r3 = raw.find((tine) => tine.id === "R3")!;
  assert.equal(r9.midi, r2.midi + 12);
  assert.equal(r10.midi, r3.midi + 12);
  assert.equal(mapPitchMatch(127, raw)?.id, "R10");
});

test("velocity scales pluck intensity and zero stays silent", () => {
  assert.equal(velocityToIntensity(0), 0);
  assert.equal(velocityToIntensity(-10), 0);
  assert.equal(velocityToIntensity(127), 1);
  assert.equal(velocityToIntensity(200), 1);
  assert.equal(velocityToIntensity(64), 64 / 127);
  assert.equal(velocityToIntensity(96), 96 / 127);
  assert.equal(formatMidiReadout(60, "R1", 96), "C4 (60) → R1 · vel 96");
  assert.equal(formatMidiReadout(47, null, 10), "B2 (47) → — · vel 10");
});

test("MIDI messages parse note on, note off, sustain, and all notes off", () => {
  assert.deepEqual(parseMidiMessage(new Uint8Array([0x90, 60, 96])), {
    kind: "note-on",
    channel: 0,
    note: 60,
    velocity: 96,
  });
  assert.deepEqual(parseMidiMessage([0x90, 60, 0]), {
    kind: "note-off",
    channel: 0,
    note: 60,
    velocity: 0,
  });
  assert.deepEqual(parseMidiMessage([0x81, 62, 40]), {
    kind: "note-off",
    channel: 1,
    note: 62,
    velocity: 40,
  });
  assert.deepEqual(parseMidiMessage([0xb0, 64, 127]), { kind: "sustain", channel: 0, down: true });
  assert.deepEqual(parseMidiMessage([0xb0, 64, 63]), { kind: "sustain", channel: 0, down: false });
  assert.deepEqual(parseMidiMessage([0xb0, 123, 0]), { kind: "all-notes-off", channel: 0 });
  assert.deepEqual(parseMidiMessage([0xb2, 120, 0]), { kind: "all-notes-off", channel: 2 });
  assert.equal(parseMidiMessage([]).kind, "ignored");
  assert.equal(parseMidiMessage(null).kind, "ignored");
  assert.equal(parseMidiMessage([0x90, 60]).kind, "ignored");
  assert.equal(parseMidiMessage([0xf8]).kind, "ignored");

  const tracker = new SustainTracker();
  tracker.noteOn(60);
  tracker.setSustain(true);
  assert.equal(tracker.noteOff(60), false);
  assert.deepEqual(tracker.setSustain(false), [60]);
  tracker.noteOn(60);
  tracker.noteOn(64);
  assert.deepEqual(tracker.allNotesOff().sort(), [60, 64]);
  assert.deepEqual(tracker.allNotesOff(), []);
});

test("computer keys cover the on-screen MIDI Keyboard from C3 to C5", () => {
  assert.equal(computerKeyToMidi("a"), 48);
  assert.equal(computerKeyToMidi("K"), 60);
  assert.equal(computerKeyToMidi("n"), 72);
  assert.equal(computerKeyToMidi("Shift"), null);
});

test("requestMIDIAccess absence never throws and reports Web MIDI unavailable", async () => {
  const engine = createMidiEngine({ requestAccess: null });
  const before = engine.snapshot();
  assert.equal(before.supported, false);
  assert.equal(before.connected, false);
  assert.match(before.error ?? "", /not available/i);
  const after = await engine.connect();
  assert.equal(after.supported, false);
  assert.equal(after.connected, false);
  assert.equal(after.inputs.length, 0);
  engine.noteOn(60, 96);
  engine.silence();
  engine.dispose();
});

test("hot-plug lists inputs and outputs and delivers filtered note messages", async () => {
  const sent: number[][] = [];
  const inputs = new Map<string, MidiPortLike>();
  const outputs = new Map<string, MidiPortLike>();
  const make = (id: string, name: string, type: "input" | "output"): MidiPortLike => ({
    id,
    name,
    manufacturer: "Test",
    type,
    state: "connected",
    onmidimessage: null,
    onstatechange: null,
    send: type === "output" ? (data) => sent.push([...data]) : undefined,
  });
  inputs.set("keys", make("keys", "Studio Keyboard", "input"));
  outputs.set("daw", make("daw", "DAW Input", "output"));

  const access: MidiAccessLike = {
    inputs: {
      forEach: (fn) => {
        for (const [key, port] of inputs) fn(port, key);
      },
    },
    outputs: {
      forEach: (fn) => {
        for (const [key, port] of outputs) fn(port, key);
      },
    },
    onstatechange: null,
  };

  const engine = createMidiEngine({ requestAccess: async () => access });
  const seen: string[] = [];
  engine.subscribe((event) => {
    if (event.message.kind === "note-on") seen.push(`${event.portId}:${event.message.note}`);
  });
  const snap = await engine.connect();
  assert.equal(snap.connected, true);
  assert.deepEqual(
    snap.inputs.map((port) => port.name),
    ["Studio Keyboard"]
  );
  assert.equal(snap.outputs[0]?.id, "daw");

  inputs.get("keys")?.onmidimessage?.({ data: [0x90, 60, 96] });
  assert.deepEqual(seen, ["keys:60"]);

  engine.setInputFilter("other");
  inputs.get("keys")?.onmidimessage?.({ data: [0x90, 62, 40] });
  assert.deepEqual(seen, ["keys:60"]);

  inputs.set("mini", make("mini", "25-Key MIDI Keyboard", "input"));
  access.onstatechange?.({});
  assert.equal(engine.snapshot().inputs.length, 2);

  engine.setInputFilter("mini");
  inputs.get("mini")?.onmidimessage?.({ data: [0x90, 48, 100] });
  assert.deepEqual(seen, ["keys:60", "mini:48"]);

  engine.setOutput("daw");
  engine.noteOn(60, 96);
  engine.noteOff(60);
  engine.noteOn(64, 0);
  assert.deepEqual(sent[0], [0x90, 60, 96]);
  assert.deepEqual(sent[1], [0x80, 60, 0]);
  engine.silence();
  assert.equal(sent.some((bytes) => bytes[0] === 0xb0 && bytes[1] === 123), true);

  inputs.get("keys")!.state = "disconnected";
  access.onstatechange?.({});
  assert.equal(
    engine.snapshot().inputs.some((port) => port.id === "keys"),
    false
  );
  engine.dispose();
});
