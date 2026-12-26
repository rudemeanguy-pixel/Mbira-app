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
check("Full Screen button is prominent", source.includes("share-qr-fullscreen-open") && styles.includes(".share-qr-fullscreen-open"));
check("clicking the QR can open full screen", source.includes('data-testid="share-mix-qr-open"') && source.includes("Show QR code full screen"));
check("full-screen overlay uses a viewport portal", source.includes("createPortal") && source.includes("share-mix-qr-fullscreen"));
check("full-screen overlay covers the viewport", styles.includes(".share-qr-fullscreen") && styles.includes("inset: 0") && styles.includes("100dvh") && styles.includes("z-index: 10000"));
check("full-screen overlay uses a pure white scan canvas", styles.includes(".share-qr-fullscreen") && styles.includes("background: #ffffff") && styles.includes("100vw"));
check("full-screen QR fills nearly the whole viewport", styles.includes("min(94vw, 90dvh)"));
check("full-screen Close sits on the overlay", source.includes('aria-label="Exit Full Screen"') && source.includes("✕") && styles.includes(".share-qr-fullscreen-close"));
check("full-screen view hides credits, meaning paragraphs, and style buttons", !source.includes("share-mix-qr-fullscreen-mode") && !source.includes("Download PNG") && !source.includes("share-mix-qr-fullscreen-people"));
check("full screen requests native fullscreen from the click handler", source.includes("flushSync") && source.includes("requestNativeFullscreen(overlay)"));

check("Escape closes the share panel only when QR full screen is closed", panel.includes("share-mix-qr-fullscreen"));
check("outside clicks ignore the QR full-screen overlay", playable.includes("share-mix-qr-fullscreen"));
check("full screen attempts native requestFullscreen", source.includes("requestFullscreen") && source.includes("requestNativeFullscreen"));
check("Share QR offers Inside-QR, Cymatic Bira, and Clean Classic modes", source.includes("Inside-QR Art") && source.includes("Cymatic Bira") && source.includes("Clean Classic QR"));
check("full-screen view shows a one-line song caption", source.includes("share-mix-qr-fullscreen-song") && !source.includes('data-testid="share-mix-qr-fullscreen-meaning-text"'));
check("song changes morph the QR instead of clearing it", source.includes("share-qr-morph") && source.includes("QR_MORPH_MS") && source.includes("artLoadGen") && styles.includes("share-qr-morph-in"));
check("cymatic waves use the Chladni helper", source.includes("cymaticModeFromSignature") && source.includes("paintCymaticCanvas"));
check("cymatic waves host the bira scene library", source.includes("BiraSceneLayer"));
check("inside QR uses the halftone renderer", source.includes("rasterInsideQr") && source.includes("InsideQrCanvas"));

const SAMPLE_URL = "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v6.3/?mix=fullscreen-test";

function installDom(): JSDOM {
  const dom = new JSDOM("<!doctype html><html><body><div id='root'></div></body></html>", {
    url: "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v6.3/",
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
  assign("HTMLCanvasElement", window.HTMLCanvasElement);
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
  class LoadedImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    width = 64;
    height = 64;
    naturalWidth = 64;
    naturalHeight = 64;
    set src(_value: string) {
      queueMicrotask(() => this.onload?.());
    }
  }
  assign("Image", LoadedImage);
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
  await flush();

  const openButton = document.querySelector('[data-testid="share-mix-qr-fullscreen-open"]') as HTMLButtonElement | null;
  const saveButton = document.querySelector('[data-testid="share-mix-save-qr"]');
  const inlineArt = document.querySelector('[data-testid="share-mix-qr-art"]');
  check("inline inside-QR art renders by default", !!inlineArt && !!openButton && !!saveButton);
  check("song meaning and credited source are visible", !!document.querySelector('[data-testid="share-mix-song-meaning-source"]')?.textContent?.includes("Sources:"));
  check("mbavarira meaning names the kurova guva death reading", (document.querySelector('[data-testid="share-mix-song-meaning-text"]')?.textContent ?? "").toLowerCase().includes("kurova guva"));
  check("full-screen overlay starts closed", !document.querySelector('[data-testid="share-mix-qr-fullscreen"]'));

  const classicButton = document.querySelector('[data-testid="share-mix-qr-mode-classic"]') as HTMLButtonElement | null;
  await React.act(async () => {
    classicButton?.click();
  });
  await flush();
  await flush();
  await new Promise((resolve) => setTimeout(resolve, 560));
  await flush();
  check("Clean Classic QR restores the SVG symbol", !!document.querySelector('[data-testid="share-mix-qr"] svg'));
  const outlineButton = document.querySelector('[data-testid="share-mix-qr-outlines-toggle"]') as HTMLButtonElement | null;
  check("classic mode offers Outline Figures", !!outlineButton);
  await React.act(async () => {
    outlineButton?.click();
  });
  await flush();
  await new Promise((resolve) => setTimeout(resolve, 560));
  await flush();
  check("Outline Figures draws gold contours on the classic QR", !!document.querySelector('[data-testid="share-mix-qr-outlines"] path'));

  const insideButton = document.querySelector('[data-testid="share-mix-qr-mode-inside"]') as HTMLButtonElement | null;
  await React.act(async () => {
    insideButton?.click();
  });
  await flush();
  await flush();
  await new Promise((resolve) => setTimeout(resolve, 560));
  await flush();
  check("Inside-QR Art returns the canvas renderer", !!document.querySelector('[data-testid="share-mix-qr-art"]'));

  openButton?.focus();
  await React.act(async () => {
    openButton?.click();
  });
  await flush();
  await flush();

  const overlay = document.querySelector('[data-testid="share-mix-qr-fullscreen"]') as HTMLElement | null;
  const closeButton = document.querySelector('[data-testid="share-mix-qr-fullscreen-close"]') as HTMLButtonElement | null;
  check("Full Screen button opens the overlay", !!overlay && overlay.getAttribute("role") === "dialog");
  check("full screen starts in Inside-QR Art", overlay?.getAttribute("data-qr-mode") === "inside" && !!document.querySelector('[data-testid="share-mix-qr-fullscreen-art"]'));
  check("full-screen view shows the mbavarira song title", document.querySelector('[data-testid="share-mix-qr-fullscreen-song"]')?.textContent === "Mbavarira (Mavembe)");
  check("full-screen view hides the long meaning paragraph", !document.querySelector('[data-testid="share-mix-qr-fullscreen-meaning-text"]'));
  check("full-screen view hides style and download buttons", !document.querySelector('[data-testid="share-mix-qr-fullscreen-download"]') && !document.querySelector('[data-testid="share-mix-qr-fullscreen-mode-inside"]'));
  check("Exit Full Screen is focused when opened", document.activeElement === closeButton);
  check("full-screen Close is labeled for exit", closeButton?.getAttribute("aria-label") === "Exit Full Screen");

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
  check("tapping the QR opens the full-screen overlay", !!document.querySelector('[data-testid="share-mix-qr-fullscreen-art"]'));

  const reopened = document.querySelector('[data-testid="share-mix-qr-fullscreen"]') as HTMLElement | null;
  await React.act(async () => {
    reopened?.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  });
  await flush();
  check("tapping the backdrop closes the overlay", !document.querySelector('[data-testid="share-mix-qr-fullscreen"]'));

  const artBeforeSongChange = document.querySelector('[data-testid="share-mix-qr-art"]');
  check("inside QR art is visible before a song change", !!artBeforeSongChange);
  await React.act(async () => {
    reactRoot.render(React.createElement(ShareQrCode, { url: SAMPLE_URL.replace("fullscreen-test", "chemutengure"), songId: "chemutengure" }));
  });
  check(
    "song change keeps the previous QR visible while the next artwork loads",
    !!document.querySelector('[data-testid="share-mix-qr-art"]') || !!document.querySelector('[data-testid="share-mix-qr-morph"] canvas')
  );
  await flush();
  await flush();
  await new Promise((resolve) => setTimeout(resolve, 560));
  await flush();
  check("song change lands on a visible inside QR", !!document.querySelector('[data-testid="share-mix-qr-art"]'));
  check(
    "song change updates the held story caption",
    (document.querySelector('[data-testid="share-mix-song-meaning-title"]')?.textContent ?? "").toLowerCase().includes("chemutengure")
  );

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
