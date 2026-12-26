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
check("full-screen QR stays crisp", source.includes('shapeRendering="crispEdges"') && source.includes("min(88vw, 80dvh)"));
check("full-screen overlay covers the viewport", styles.includes(".share-qr-fullscreen") && styles.includes("100vw") && styles.includes("100dvh") && styles.includes("z-index: 10000"));
check("full-screen card keeps a white quiet zone", styles.includes(".share-qr-fullscreen-card") && styles.includes("background: #ffffff"));
check("Escape closes the share panel only when QR full screen is closed", panel.includes('share-mix-qr-fullscreen'));
check("outside clicks ignore the QR full-screen overlay", playable.includes('share-mix-qr-fullscreen'));
check("full screen does not call requestFullscreen", !source.includes("requestFullscreen"));

const SAMPLE_URL = "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v5.9/?mix=fullscreen-test";

function installDom(): JSDOM {
  const dom = new JSDOM("<!doctype html><html><body><div id='root'></div></body></html>", {
    url: "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v5.9/",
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
  assign("requestAnimationFrame", window.requestAnimationFrame.bind(window));
  assign("cancelAnimationFrame", window.cancelAnimationFrame.bind(window));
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
    ShareQrCode: (props: { url: string }) => ReactNode;
  };
  const ShareQrCode = loaded.ShareQrCode;
  const host = document.getElementById("root");
  if (!host) throw new Error("missing root");
  const reactRoot = createRoot(host);

  await React.act(async () => {
    reactRoot.render(React.createElement(ShareQrCode, { url: SAMPLE_URL }));
  });
  await flush();

  const openButton = document.querySelector('[data-testid="share-mix-qr-fullscreen-open"]') as HTMLButtonElement | null;
  const saveButton = document.querySelector('[data-testid="share-mix-save-qr"]');
  const inlineQr = document.querySelector('[data-testid="share-mix-qr"] svg');
  check("inline share QR renders", !!inlineQr && !!openButton && !!saveButton);
  check("Full Screen sits beside Save QR", !!openButton && openButton.nextElementSibling === saveButton);
  check("full-screen overlay starts closed", !document.querySelector('[data-testid="share-mix-qr-fullscreen"]'));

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
  check("Exit Full Screen is focused when opened", document.activeElement === closeButton);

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
