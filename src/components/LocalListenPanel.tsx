import { useEffect, useRef, useState } from "react";
import {
  collectBufferPitches,
  decodeLocalMedia,
  detectPitchHz,
  hzToNoteName,
  matchSongFromPitchClasses,
  nearestKeyForHz,
  type ListenMatch,
  type ListenSongHint,
} from "../lib/localListen";

export function LocalListenPanel({
  songs,
  tuningId,
  keyHz,
  onApplyMatch,
}: {
  songs: ListenSongHint[];
  tuningId: string;
  keyHz: Array<{ id: string; hz: number }>;
  onApplyMatch: (match: ListenMatch) => void;
}) {
  const [status, setStatus] = useState("Files and microphone stay on this device.");
  const [match, setMatch] = useState<ListenMatch | null>(null);
  const [listening, setListening] = useState(false);
  const [songOverride, setSongOverride] = useState("");
  const micRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const stopMic = () => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    micRef.current?.getTracks().forEach((track) => track.stop());
    micRef.current = null;
    setListening(false);
  };

  useEffect(() => () => stopMic(), []);

  const finishMatch = (hzList: number[]) => {
    const notes = hzList.map(hzToNoteName).filter(Boolean);
    const keys = hzList
      .map((hz) => nearestKeyForHz(hz, keyHz)?.id)
      .filter((id): id is string => Boolean(id));
    const pcs = hzList.map((hz) => Math.round(69 + 12 * Math.log2(hz / 440)) % 12);
    const next = matchSongFromPitchClasses(pcs, songs, tuningId);
    if (!next) {
      setStatus("Heard sound, but no song match yet.");
      return;
    }
    next.notes = [...new Set(notes)].slice(0, 12);
    next.keys = [...new Set(keys)].slice(0, 12);
    setMatch(next);
    setSongOverride(next.songId);
    setStatus(`Suggested ${next.songLabel} · ${Math.round(next.confidence * 100)}% confidence`);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    stopMic();
    setStatus("Reading the file on this device…");
    try {
      const ctx = ctxRef.current ?? new AudioContext();
      ctxRef.current = ctx;
      const buffer = await decodeLocalMedia(file, ctx);
      finishMatch(collectBufferPitches(buffer));
    } catch {
      setStatus("This browser could not decode that audio or video file locally.");
    }
  };

  const startMic = async () => {
    stopMic();
    setStatus("Requesting the microphone…");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      micRef.current = stream;
      const ctx = ctxRef.current ?? new AudioContext();
      ctxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const data = new Float32Array(analyser.fftSize);
      const heard: number[] = [];
      setListening(true);
      setStatus("Listening… tap Stop listening when you are done.");
      const tick = () => {
        analyser.getFloatTimeDomainData(data);
        const hz = detectPitchHz(data, ctx.sampleRate);
        if (hz) heard.push(hz);
        if (heard.length >= 12) {
          finishMatch(heard);
          stopMic();
          setStatus("Microphone stopped after the listen.");
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setStatus("Microphone permission was not granted.");
      stopMic();
    }
  };

  return (
    <div data-testid="local-listen-panel" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ fontSize: 12, fontWeight: 800 }}>Listen locally · song, tuning, keys</div>
      <div style={{ fontSize: 11, opacity: 0.8 }}>Uploads and the microphone are processed on this device. Nothing is sent away.</div>
      <label style={{ fontSize: 12 }}>
        Upload audio or video
        <input
          data-testid="listen-file"
          type="file"
          accept="audio/*,video/*"
          onChange={(event) => void onFile(event.target.files?.[0])}
        />
      </label>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" data-testid="listen-mic" onClick={() => void startMic()} disabled={listening}>
          Listen with microphone
        </button>
        <button type="button" data-testid="listen-stop" onClick={stopMic}>
          Stop listening
        </button>
      </div>
      <div data-testid="listen-status" style={{ fontSize: 12 }}>{status}</div>
      {match ? (
        <div data-testid="listen-match" style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 6 }}>
          <div>
            Suggested song {match.songLabel} · tuning {match.tuningId} · {match.progression} · {Math.round(match.confidence * 100)}%
          </div>
          <label>
            Correct the song
            <select
              data-testid="listen-song-correct"
              value={songOverride || match.songId}
              onChange={(event) => setSongOverride(event.target.value)}
            >
              {songs.map((song) => (
                <option key={song.id} value={song.id}>
                  {song.label}
                </option>
              ))}
            </select>
          </label>
          <div data-testid="listen-keys">Detected keys: {match.keys.join(", ") || "none yet"}</div>
          <div>Detected notes: {match.notes.join(", ") || "none yet"}</div>
          <button
            type="button"
            data-testid="listen-apply"
            onClick={() => {
              const song = songs.find((item) => item.id === (songOverride || match.songId));
              onApplyMatch({
                ...match,
                songId: song?.id ?? match.songId,
                songLabel: song?.label ?? match.songLabel,
                progression: song?.prog ?? match.progression,
              });
            }}
          >
            Use this match
          </button>
        </div>
      ) : null}
    </div>
  );
}
