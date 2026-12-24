import { useEffect, useState } from "react";
import PlayableMbira from "./instruments/PlayableMbira";
import { useGrokTheme } from "./lib/canvasShim";
import { ReferencePitchControl } from "./components/ReferencePitchControl";
import { AboutSourcesButton } from "./components/SourcesCredits";
import { saveActiveInstrument } from "./lib/instrumentStorage";
import { APP_VERSION, APP_VERSION_LABEL } from "./lib/appVersion";
import { APP_INSTRUMENT_ID, resolveMbiraOnlyInstrument } from "./lib/appInstrument";
import { decodeMixShare, readMixPayloadFromLocation, urlWithInstrument } from "./lib/mixShare";
import { setReferenceHz } from "./lib/referencePitch";

function readBoot(): { payload: string | null } {
  if (typeof window === "undefined") return { payload: null };
  const payload = readMixPayloadFromLocation(window.location);
  if (payload) {
    const decoded = decodeMixShare(payload);
    if (decoded.ok) {
      setReferenceHz(decoded.state.referenceHz);
      return { payload };
    }
  }
  return { payload: null };
}

export default function App() {
  const theme = useGrokTheme();
  const [boot] = useState(readBoot);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const sync = () => {
      const next = resolveMbiraOnlyInstrument(window.location.hash);
      const nextUrl = urlWithInstrument(window.location.href, next);
      const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextUrl !== current) window.history.replaceState(null, "", nextUrl);
      saveActiveInstrument(next);
    };
    const nextUrl = urlWithInstrument(window.location.href, APP_INSTRUMENT_ID);
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== current) window.history.replaceState(null, "", nextUrl);
    saveActiveInstrument(APP_INSTRUMENT_ID);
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
        data-testid="app-top-bar"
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
        <div
          data-testid="app-brand"
          style={{ display: "flex", flexDirection: "column", justifyContent: "center", lineHeight: 1.15, minWidth: 0 }}
        >
          <strong style={{ fontSize: 13, letterSpacing: 0.2 }}>Mbira Bliss</strong>
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: 0.15, color: theme.text.secondary }}>
            Honoring the Ancestors
          </span>
        </div>
        <span
          data-testid="app-version"
          data-version={APP_VERSION}
          title={`Mbira Bliss ${APP_VERSION}`}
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
        <div style={{ flex: 1 }} />
        <AboutSourcesButton compact />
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

      <main aria-label="Mbira Bliss">
        <PlayableMbira sharedPayload={boot.payload} />
      </main>
    </div>
  );
}
