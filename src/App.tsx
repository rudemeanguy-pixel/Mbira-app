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
import { APP_VERSION, APP_VERSION_LABEL } from "./lib/appVersion";
import { decodeMixShare, readMixPayloadFromLocation, urlWithInstrument } from "./lib/mixShare";
import { setReferenceHz } from "./lib/referencePitch";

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
  const raw = window.location.hash.replace(/^#/, "").split("?")[0].trim().toLowerCase();
  const match = INSTRUMENTS.find((item) => item.id === raw);
  return match ? match.id : null;
}

function readBoot(): { instrument: InstrumentId; payload: string | null } {
  if (typeof window === "undefined") return { instrument: "mbira", payload: null };
  const payload = readMixPayloadFromLocation(window.location);
  if (payload) {
    const decoded = decodeMixShare(payload);
    if (decoded.ok) {
      setReferenceHz(decoded.state.referenceHz);
      return { instrument: "mbira", payload };
    }
  }
  return { instrument: readHash() ?? loadActiveInstrument(INSTRUMENT_IDS, "mbira"), payload: null };
}

export default function App() {
  const theme = useGrokTheme();
  const [boot] = useState(readBoot);
  const [instrument, setInstrument] = useState<InstrumentId>(boot.instrument);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const sync = () => {
      const next = readHash() ?? loadActiveInstrument(INSTRUMENT_IDS, "mbira");
      const nextUrl = urlWithInstrument(window.location.href, next);
      const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextUrl !== current) window.history.replaceState(null, "", nextUrl);
      setInstrument(next);
      saveActiveInstrument(next);
    };
    const nextUrl = urlWithInstrument(window.location.href, boot.instrument);
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== current) window.history.replaceState(null, "", nextUrl);
    saveActiveInstrument(boot.instrument);
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [boot.instrument]);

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
    const nextUrl = urlWithInstrument(window.location.href, id);
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== current) window.history.replaceState(null, "", nextUrl);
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
        <strong style={{ fontSize: 13, letterSpacing: 0.2 }}>Mbira App</strong>
        <span
          data-testid="app-version"
          data-version={APP_VERSION}
          title={`Mbira App ${APP_VERSION}`}
          style={{
            marginRight: 4,
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 0.3,
            color: "#1A120C",
            background: "#F59E0B",
            borderRadius: 999,
            padding: "2px 7px",
          }}
        >
          {APP_VERSION_LABEL}
        </span>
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
        {instrument === "mbira" ? <PlayableMbira sharedPayload={boot.payload} /> : null}
        {instrument === "njari" ? <PlayableNjari /> : null}
        {instrument === "matepe" ? <PlayableMatepe /> : null}
        {instrument === "nyunga-nyunga" ? <PlayableNyungaNyunga /> : null}
        {instrument === "ngoni" ? <PlayableNgoni /> : null}
        {instrument === "electric-mbira" ? <PlayableElectricMbira /> : null}
      </main>
    </div>
  );
}
