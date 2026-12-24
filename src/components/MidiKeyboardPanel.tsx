import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useGrokTheme } from "../lib/canvasShim";
import {
  MIDI_STRIP_END,
  MIDI_STRIP_START,
  type MidiEngineSnapshot,
  type MidiMapMode,
  computerKeyToMidi,
  isBlackMidiKey,
  midiNoteName,
} from "../lib/midiEngine";

export interface MidiKeyboardPanelProps {
  snapshot: MidiEngineSnapshot;
  readout: string;
  stripNote: number | null;
  mappingMode: MidiMapMode;
  midiOut: boolean;
  inputId: string;
  outputId: string;
  onConnect: () => void;
  onInput: (id: string) => void;
  onOutput: (id: string) => void;
  onMappingMode: (mode: MidiMapMode) => void;
  onMidiOut: (on: boolean) => void;
  onPlay: (note: number, velocity: number) => void;
}

const STRIP_NOTES: number[] = [];
for (let note = MIDI_STRIP_START; note <= MIDI_STRIP_END; note += 1) STRIP_NOTES.push(note);
const WHITE_NOTES = STRIP_NOTES.filter((note) => !isBlackMidiKey(note));
const BLACK_NOTES = STRIP_NOTES.filter((note) => isBlackMidiKey(note));

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || target.isContentEditable;
}

export function MidiKeyboardPanel({
  snapshot,
  readout,
  stripNote,
  mappingMode,
  midiOut,
  inputId,
  outputId,
  onConnect,
  onInput,
  onOutput,
  onMappingMode,
  onMidiOut,
  onPlay,
}: MidiKeyboardPanelProps) {
  const theme = useGrokTheme();
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [stripFocused, setStripFocused] = useState(false);
  const connected = snapshot.connected;
  const deviceConnected = snapshot.inputs.length > 0;

  const playFromPointer = (event: ReactPointerEvent<HTMLButtonElement>, note: number) => {
    event.preventDefault();
    event.stopPropagation();
    stripRef.current?.focus();
    onPlay(note, 96);
  };

  const fieldStyle = {
    width: "100%",
    minHeight: 34,
    borderRadius: 8,
    border: `1px solid ${theme.border.strong}`,
    background: theme.bg.elevated,
    color: theme.text.primary,
    padding: "4px 8px",
    fontSize: 12,
  } as const;

  const modeButton = (mode: MidiMapMode, label: string) => {
    const active = mappingMode === mode;
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={() => onMappingMode(mode)}
        style={{
          minHeight: 32,
          padding: "6px 10px",
          borderRadius: 8,
          border: active ? "1px solid #F59E0B" : `1px solid ${theme.border.strong}`,
          background: active ? "#B45309" : theme.bg.elevated,
          color: active ? "#FFFFFF" : theme.text.primary,
          fontSize: 12,
          fontWeight: 800,
          cursor: "pointer",
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <div
      role="region"
      aria-label="MIDI Keyboard"
      style={{
        marginBottom: 12,
        padding: "10px 12px",
        borderRadius: 12,
        background: theme.bg.elevated,
        border: "1px solid rgba(245, 158, 11, 0.55)",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 22 }}>
        <strong style={{ fontSize: 13, letterSpacing: 0.2, color: "#F59E0B" }}>MIDI Keyboard</strong>
        <span style={{ fontSize: 11, color: theme.text.secondary, fontVariantNumeric: "tabular-nums" }}>
          {deviceConnected ? `${snapshot.inputs.length} input${snapshot.inputs.length === 1 ? "" : "s"}` : "No input yet"}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 8,
          alignItems: "end",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>Connection</span>
          <button
            type="button"
            onClick={onConnect}
            disabled={!snapshot.supported}
            style={{
              minHeight: 34,
              borderRadius: 8,
              border: connected ? "1px solid #22C55E" : "1px solid #F59E0B",
              background: !snapshot.supported ? theme.bg.subtle : connected ? "#166534" : "#B45309",
              color: !snapshot.supported ? theme.text.secondary : "#FFFFFF",
              fontSize: 12,
              fontWeight: 800,
              cursor: snapshot.supported ? "pointer" : "default",
            }}
          >
            {connected ? "MIDI Connected" : "Connect MIDI"}
          </button>
        </div>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>Input</span>
          <select
            aria-label="MIDI input"
            value={inputId}
            disabled={!connected}
            onChange={(event) => onInput(event.target.value)}
            style={fieldStyle}
          >
            <option value="all">All MIDI Inputs</option>
            {snapshot.inputs.map((port) => (
              <option key={port.id} value={port.id}>
                {port.name}
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>Output</span>
          <select
            aria-label="MIDI output"
            value={outputId}
            disabled={!connected}
            onChange={(event) => onOutput(event.target.value)}
            style={fieldStyle}
          >
            <option value="">No MIDI Output</option>
            {snapshot.outputs.map((port) => (
              <option key={port.id} value={port.id}>
                {port.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", minHeight: 32 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>Mapping</span>
        {modeButton("pitch", "Pitch Match")}
        {modeButton("compact", "Compact MIDI")}
        <span style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary, marginLeft: 4 }}>MIDI Out</span>
        <button
          type="button"
          aria-pressed={!midiOut}
          onClick={() => onMidiOut(false)}
          style={{
            minHeight: 32,
            padding: "6px 10px",
            borderRadius: 8,
            border: !midiOut ? "1px solid #F59E0B" : `1px solid ${theme.border.strong}`,
            background: !midiOut ? "#B45309" : theme.bg.elevated,
            color: !midiOut ? "#FFFFFF" : theme.text.primary,
            fontSize: 12,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          Off
        </button>
        <button
          type="button"
          aria-pressed={midiOut}
          onClick={() => onMidiOut(true)}
          style={{
            minHeight: 32,
            padding: "6px 10px",
            borderRadius: 8,
            border: midiOut ? "1px solid #22C55E" : `1px solid ${theme.border.strong}`,
            background: midiOut ? "#166534" : theme.bg.elevated,
            color: midiOut ? "#FFFFFF" : theme.text.primary,
            fontSize: 12,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          On
        </button>
      </div>

      <div
        data-testid="midi-readout"
        aria-live="polite"
        style={{
          height: 18,
          lineHeight: "18px",
          fontSize: 12,
          fontWeight: 700,
          color: theme.text.primary,
          fontVariantNumeric: "tabular-nums",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {readout}
      </div>

      <div
        role="status"
        style={{
          height: 32,
          lineHeight: "16px",
          fontSize: 11,
          color: theme.text.secondary,
          overflow: "hidden",
        }}
      >
        {snapshot.error
          ? snapshot.error
          : midiOut && !outputId
            ? "Select an output to send Note On and Note Off when a tine or the sequencer plays."
            : midiOut
              ? "MIDI Out sends the tine's pitch when you play or when the lead pattern steps."
              : "Pitch Match follows the tuning. Compact MIDI starts at C3 and walks lower-left, upper-left, then right, including R9/R10 when those tines are on the board."}
      </div>

      <div
        ref={stripRef}
        tabIndex={0}
        data-testid="midi-strip"
        aria-label="On-screen MIDI Keyboard"
        onFocus={() => setStripFocused(true)}
        onBlur={() => setStripFocused(false)}
        onKeyDown={(event) => {
          if (event.repeat || isTypingTarget(event.target)) return;
          const note = computerKeyToMidi(event.key);
          if (note == null) return;
          event.preventDefault();
          event.stopPropagation();
          onPlay(note, 100);
        }}
        style={{
          position: "relative",
          height: 92,
          borderRadius: 8,
          background: "#120C08",
          border: `1px solid ${theme.border.strong}`,
          boxShadow: stripFocused ? "0 0 0 2px rgba(245, 158, 11, 0.75)" : "none",
          overflow: "hidden",
          touchAction: "manipulation",
          outline: "none",
        }}
      >
        <div style={{ display: "flex", height: "100%", gap: 1, padding: 2 }}>
          {WHITE_NOTES.map((note) => {
            const active = stripNote === note;
            const label = note % 12 === 0 ? midiNoteName(note) : "";
            return (
              <button
                key={note}
                type="button"
                data-midi-key={note}
                aria-label={midiNoteName(note)}
                onPointerDown={(event) => playFromPointer(event, note)}
                style={{
                  flex: "1 1 0",
                  minWidth: 0,
                  height: "100%",
                  border: "none",
                  borderRadius: 3,
                  background: active ? "#F59E0B" : "#F6E8D4",
                  color: "#1A120C",
                  fontSize: 8,
                  fontWeight: 800,
                  padding: "0 0 4px",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
        {BLACK_NOTES.map((note) => {
          const whitesBefore = WHITE_NOTES.filter((white) => white < note).length;
          const left = (whitesBefore / WHITE_NOTES.length) * 100;
          const active = stripNote === note;
          return (
            <button
              key={note}
              type="button"
              data-midi-key={note}
              aria-label={midiNoteName(note)}
              onPointerDown={(event) => playFromPointer(event, note)}
              style={{
                position: "absolute",
                top: 2,
                left: `calc(${left}% - 8px)`,
                width: 16,
                height: 54,
                zIndex: 2,
                borderRadius: "0 0 3px 3px",
                border: "1px solid rgba(245, 158, 11, 0.55)",
                background: active ? "#F59E0B" : "#140E0A",
                color: active ? "#1A120C" : "#F6E8D4",
                padding: 0,
                cursor: "pointer",
              }}
            />
          );
        })}
      </div>
      <div style={{ height: 14, lineHeight: "14px", fontSize: 10, color: theme.text.tertiary, overflow: "hidden" }}>
        C3–C5. Focus this keyboard and play computer keys A through N.
      </div>
    </div>
  );
}
