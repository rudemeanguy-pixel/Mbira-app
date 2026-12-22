import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { installAudioGate, installAudioUnlockGestures } from "./lib/audioGate";
import "./styles.css";

installAudioGate();
installAudioUnlockGestures();

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing #root");
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    window.location.reload();
  });
  window.addEventListener("load", () => {
    const base = import.meta.env.BASE_URL;
    void navigator.serviceWorker
      .register(`${base}sw.js`, { scope: base, updateViaCache: "none" })
      .then((registration) => void registration.update())
      .catch(() => undefined);
  });
}
