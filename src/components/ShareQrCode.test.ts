import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import type { ReactNode } from "react";
import { createServer } from "vite";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const source = readFileSync(join(root, "src/components/ShareQrCode.tsx"), "utf8");
const styles = readFileSync(join(root, "src/styles.css"), "utf8");
const panel = readFileSync(join(root, "src/components/ShareMixPanel.tsx"), "utf8");
const playable = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

check("Share QR offers a Full Screen button", source.includes("Full Screen") && source.includes('data-testid="share-mix-qr-fullscreen-open"'));
check("clicking the QR can open full screen", source.includes('data-testid="share-mix-qr-open"') && source.includes("Show QR code full screen"));
check("full-screen overlay uses a viewport portal", source.includes("createPortal") && source.includes("share-mix-qr-fullscreen"));
check("full-screen QR stays crisp", source.includes('shapeRendering="crispEdges"') && source.includes("min(78vw, calc(100dvh - 280px))"));
check("inline QR stays square when the share panel is narrow", source.includes('height: "auto"') && source.includes('aspectRatio: "1 / 1"'));
check("full-screen overlay covers the viewport", styles.includes(".share-qr-fullscreen") && styles.includes("100vw") && styles.includes("100dvh") && styles.includes("z-index: 10000"));
check("full-screen overlay uses the obsidian cymatic field", styles.includes("background: #12100e"));
check("full-screen card keeps a white quiet zone", styles.includes(".share-qr-fullscreen-card") && styles.includes("background: #ffffff"));
check("Escape closes the share panel only when QR full screen is closed", panel.includes('share-mix-qr-fullscreen'));
check("outside clicks ignore the QR full-screen overlay", playable.includes('share-mix-qr-fullscreen'));
check("full screen does not call requestFullscreen", !source.includes("requestFullscreen"));
check("Share QR offers an Outline Figures toggle", source.includes("Outline Figures") && source.includes("Hide Outlines") && source.includes("share-mix-qr-outlines-toggle"));
check("full-screen view offers Cymatic Waves and Download PNG", source.includes("Cymatic Waves") && source.includes("Download PNG") && source.includes("share-mix-qr-fullscreen-cymatic-toggle"));
check("full-screen view shows song credits", source.includes("share-mix-qr-fullscreen-credits") && source.includes("songFullscreenCredit"));
check("Save QR can stamp outlines into the PNG", source.includes("outlinesOn ? figures : null"));
check("cymatic waves use the Chladni helper", source.includes("cymaticModeFromSignature") && source.includes("paintCymaticCanvas"));
check("cymatic waves host the bira scene library", source.includes("BiraSceneLayer"));

const SAMPLE_URL = "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v6.0/?mix=fullscreen-test";

function installDom(): JSDOM {
  const dom = new JSDOM("<!doctype html><html><body><div id='root'></div></body></html>", {
    url: "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v6.0/",
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const assign = (key: string, value: unknown) => {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  };
  assign("window", window);
  assign("document", window.document);
  assign("navigator", window.navigator);
  assign("HTMLElement", window.HTMLElement);
  assign("HTMLButtonElement", window.HTMLButtonElement);
  assign("SVGElement", window.SVGElement);
  assign("Node", window.Node);
  assign("Element", window.Element);
  assign("DocumentFragment", window.DocumentFragment);
  assign("MutationObserver", window.MutationObserver);
  assign("getComputedStyle", window.getComputedStyle.bind(window));
  assign("requestAnimationFrame", (cb: FrameRequestCallback) => window.setTimeout(() => cb(Date.now()), 0) as unknown as number);
  assign("cancelAnimationFrame", (id: number) => window.clearTimeout(id));
  if (typeof window.matchMedia !== "function") {
    assign("matchMedia", () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
  }
  assign("KeyboardEvent", window.KeyboardEvent);
  assign("MouseEvent", window.MouseEvent);
  assign("Event", window.Event);
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  return dom;
}

async function flush(): Promise<void> {
  await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

const vite = await createServer({
  root,
  configFile: join(root, "vite.config.ts"),
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  installDom();
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const loaded = (await vite.ssrLoadModule("/src/components/ShareQrCode.tsx")) as {
    ShareQrCode: (props: { url: string; songId?: string }) => ReactNode;
  };
  const ShareQrCode = loaded.ShareQrCode;
  const host = document.getElementById("root");
  if (!host) throw new Error("missing root");
  const reactRoot = createRoot(host);

  await React.act(async () => {
    reactRoot.render(React.createElement(ShareQrCode, { url: SAMPLE_URL, songId: "mbavarira" }));
  });
  await flush();

  const openButton = document.querySelector('[data-testid="share-mix-qr-fullscreen-open"]') as HTMLButtonElement | null;
  const outlineButton = document.querySelector('[data-testid="share-mix-qr-outlines-toggle"]') as HTMLButtonElement | null;
  const saveButton = document.querySelector('[data-testid="share-mix-save-qr"]');
  const inlineQr = document.querySelector('[data-testid="share-mix-qr"] svg');
  check("inline share QR renders", !!inlineQr && !!openButton && !!saveButton && !!outlineButton);
  check("Full Screen, Outline Figures, and Save QR sit together", !!openButton && openButton.nextElementSibling === outlineButton && outlineButton?.nextElementSibling === saveButton);
  check("outlines start hidden", !document.querySelector('[data-testid="share-mix-qr-outlines"]'));
  check("full-screen overlay starts closed", !document.querySelector('[data-testid="share-mix-qr-fullscreen"]'));

  await React.act(async () => {
    outlineButton?.click();
  });
  await flush();
  check("Outline Figures draws gold contours on the inline QR", !!document.querySelector('[data-testid="share-mix-qr-outlines"] path'));
  check("toggle label becomes Hide Outlines", (outlineButton?.textContent ?? "").includes("Hide Outlines"));

  openButton?.focus();
  await React.act(async () => {
    openButton?.click();
  });
  await flush();

  const overlay = document.querySelector('[data-testid="share-mix-qr-fullscreen"]') as HTMLElement | null;
  const fullscreenSvg = document.querySelector('[data-testid="share-mix-qr-fullscreen-svg"]') as SVGElement | null;
  const closeButton = document.querySelector('[data-testid="share-mix-qr-fullscreen-close"]') as HTMLButtonElement | null;
  check("Full Screen button opens the overlay", !!overlay && overlay.getAttribute("role") === "dialog");
  check("full-screen overlay renders the QR SVG", !!fullscreenSvg && fullscreenSvg.getAttribute("shape-rendering") === "crispEdges");
  check("full-screen QR uses a white quiet-zone background", fullscreenSvg?.style.background === "rgb(255, 255, 255)" || fullscreenSvg?.getAttribute("style")?.includes("#FFFFFF") === true || fullscreenSvg?.style.background === "#FFFFFF");
  check("full-screen QR stays square", fullscreenSvg?.style.aspectRatio === "1 / 1" || fullscreenSvg?.getAttribute("style")?.includes("aspect-ratio") === true);
  check("full-screen QR keeps outlines when the toggle is on", !!document.querySelector('[data-testid="share-mix-qr-fullscreen-svg"] [data-testid="share-mix-qr-outlines"]'));
  check("full screen enables the cymatic wave field", overlay?.getAttribute("data-cymatic") === "on" && !!document.querySelector('[data-testid="share-mix-qr-cymatic-canvas"]'));
  check("full screen shows the bira scene library", !!document.querySelector('[data-testid="share-mix-qr-bira-scenes"] [data-bira-motif]'));
  check("full-screen view shows the mbavarira song title", document.querySelector('[data-testid="share-mix-qr-fullscreen-song"]')?.textContent === "Mbavarira (Mavembe)");
  check(
    "full-screen view shows the repo masters list",
    document.querySelector('[data-testid="share-mix-qr-fullscreen-people"]')?.textContent ===
      "Forward Kwenda, Josephat Mandaza, Pasivillias Tandi, Ronald Musekiwa, Tute Chigamba"
  );
  check("Exit Full Screen is focused when opened", document.activeElement === closeButton);

  const fullscreenOutline = document.querySelector('[data-testid="share-mix-qr-fullscreen-outlines-toggle"]') as HTMLButtonElement | null;
  await React.act(async () => {
    fullscreenOutline?.click();
  });
  await flush();
  check("Hide Outlines in full screen removes the contours", !document.querySelector('[data-testid="share-mix-qr-outlines"]'));
  await React.act(async () => {
    fullscreenOutline?.click();
  });
  await flush();
  check("Outline Figures can be turned back on in full screen", !!document.querySelector('[data-testid="share-mix-qr-fullscreen-svg"] [data-testid="share-mix-qr-outlines"]'));

  const cymaticToggle = document.querySelector('[data-testid="share-mix-qr-fullscreen-cymatic-toggle"]') as HTMLButtonElement | null;
  const downloadButton = document.querySelector('[data-testid="share-mix-qr-fullscreen-download"]');
  check("full-screen actions include Cymatic Waves, Download PNG, and Close", !!cymaticToggle && !!downloadButton && !!closeButton);
  await React.act(async () => {
    cymaticToggle?.click();
  });
  await flush();
  check("Cymatic Waves can be turned off", overlay?.getAttribute("data-cymatic") === "off" && !document.querySelector('[data-testid="share-mix-qr-cymatic-canvas"]'));
  await React.act(async () => {
    cymaticToggle?.click();
  });
  await flush();
  check("Cymatic Waves can be turned back on", !!document.querySelector('[data-testid="share-mix-qr-cymatic-canvas"]'));

  await React.act(async () => {
    closeButton?.click();
  });
  await flush();
  check("Close button dismisses the overlay", !document.querySelector('[data-testid="share-mix-qr-fullscreen"]'));
  check("focus returns to Full Screen after close", document.activeElement === openButton);

  await React.act(async () => {
    openButton?.click();
  });
  await flush();
  check("Full Screen can reopen the overlay", !!document.querySelector('[data-testid="share-mix-qr-fullscreen"]'));

  await React.act(async () => {
    document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });
  await flush();
  check("Escape closes the full-screen overlay", !document.querySelector('[data-testid="share-mix-qr-fullscreen"]'));

  const qrOpen = document.querySelector('[data-testid="share-mix-qr-open"]') as HTMLButtonElement | null;
  await React.act(async () => {
    qrOpen?.click();
  });
  await flush();
  check("tapping the QR opens the full-screen overlay", !!document.querySelector('[data-testid="share-mix-qr-fullscreen-svg"]'));

  const reopened = document.querySelector('[data-testid="share-mix-qr-fullscreen"]') as HTMLElement | null;
  await React.act(async () => {
    reopened?.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  });
  await flush();
  check("tapping the backdrop closes the overlay", !document.querySelector('[data-testid="share-mix-qr-fullscreen"]'));

  await React.act(async () => {
    reactRoot.unmount();
  });
} finally {
  await vite.close();
}

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("share qr code tests passed");
