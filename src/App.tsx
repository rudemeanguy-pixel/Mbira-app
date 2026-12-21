import { useEffect, useMemo, useState } from "react";
import PlayableMbira from "./instruments/PlayableMbira";
import PlayableNjari from "./instruments/PlayableNjari";
import PlayableMatepe from "./instruments/PlayableMatepe";
import PlayableNyungaNyunga from "./instruments/PlayableNyungaNyunga";
import PlayableNgoni from "./instruments/PlayableNgoni";
import PlayableElectricMbira from "./instruments/PlayableElectricMbira";
import { stopAllInstrumentAudio } from "./lib/audioGate";
import { useGrokTheme } from "./lib/canvasShim";
import { ReferencePitchControl } from "./components/ReferencePitchControl";
import { loadActiveInstrument, saveActiveInstrument } from "./lib/instrumentStorage";

const INSTRUMENTS = [
  { id: "mbira", hash: "#mbira", label: "Mbira", title: "Playable Mbira" },
  { id: "njari", hash: "#njari", label: "Njari", title: "Playable Njari" },
  { id: "matepe", hash: "#matepe", label: "Matepe", title: "Playable Matepe" },
  { id: "nyunga-nyunga", hash: "#nyunga-nyunga", label: "Nyunga Nyunga", title: "Playable Nyunga Nyunga" },
  { id: "ngoni", hash: "#ngoni", label: "Ngoni", title: "Playable Ngoni" },
  { id: "electric-mbira", hash: "#electric-mbira", label: "Electric Mbira", title: "Playable Electric Mbira" },
] as const;

type InstrumentId = (typeof INSTRUMENTS)[number]["id"];

const INSTRUMENT_IDS = INSTRUMENTS.map((item) => item.id);

function readHash(): InstrumentId | null {
  const raw = window.location.hash.replace(/^#/, "").trim().toLowerCase();
  const match = INSTRUMENTS.find((item) => item.id === raw);
  return match ? match.id : null;
}

function readInitialInstrument(): InstrumentId {
  return readHash() ?? loadActiveInstrument(INSTRUMENT_IDS, "mbira");
}

export default function App() {
  const theme = useGrokTheme();
  const [instrument, setInstrument] = useState<InstrumentId>(() =>
    typeof window === "undefined" ? "mbira" : readInitialInstrument()
  );
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const sync = () => {
      const next = readHash() ?? loadActiveInstrument(INSTRUMENT_IDS, "mbira");
      setInstrument(next);
      saveActiveInstrument(next);
    };
    if (!window.location.hash) {
      const initial = readInitialInstrument();
      window.history.replaceState(null, "", `#${initial}`);
      setInstrument(initial);
      saveActiveInstrument(initial);
    } else {
      saveActiveInstrument(readInitialInstrument());
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    const onPrompt = (event: BeforeInstallPromptEvent) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const active = useMemo(
    () => INSTRUMENTS.find((item) => item.id === instrument) ?? INSTRUMENTS[0],
    [instrument]
  );

  const switchTo = (id: InstrumentId) => {
    if (id === instrument) return;
    stopAllInstrumentAudio();
    saveActiveInstrument(id);
    window.location.hash = id;
    setInstrument(id);
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: theme.bg.base,
        color: theme.text.primary,
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 8,
          padding: "8px 10px",
          background: theme.bg.elevated,
          borderBottom: `1px solid ${theme.border.strong}`,
        }}
      >
        <strong style={{ fontSize: 13, letterSpacing: 0.2, marginRight: 4 }}>Mbira App</strong>
        <nav style={{ display: "flex", flexWrap: "wrap", gap: 6, flex: 1 }}>
          {INSTRUMENTS.map((item) => {
            const selected = item.id === instrument;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTo(item.id)}
                aria-current={selected ? "page" : undefined}
                style={{
                  borderRadius: 999,
                  border: selected ? "2px solid #F59E0B" : `1px solid ${theme.border.strong}`,
                  background: selected ? "#B45309" : theme.bg.subtle,
                  color: selected ? "#FFFFFF" : theme.text.primary,
                  padding: "6px 10px",
                  fontSize: 12.5,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
        <ReferencePitchControl />
        {installEvent && !installed ? (
          <button
            type="button"
            onClick={() => {
              void install();
            }}
            style={{
              borderRadius: 999,
              border: "none",
              background: "#059669",
              color: "#FFFFFF",
              padding: "6px 12px",
              fontSize: 12.5,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Install App
          </button>
        ) : null}
      </div>

      <main aria-label={active.title}>
        {instrument === "mbira" ? <PlayableMbira /> : null}
        {instrument === "njari" ? <PlayableNjari /> : null}
        {instrument === "matepe" ? <PlayableMatepe /> : null}
        {instrument === "nyunga-nyunga" ? <PlayableNyungaNyunga /> : null}
        {instrument === "ngoni" ? <PlayableNgoni /> : null}
        {instrument === "electric-mbira" ? <PlayableElectricMbira /> : null}
      </main>
    </div>
  );
}
