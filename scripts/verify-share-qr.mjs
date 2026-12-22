/**
 * Production-build check: Mbavarira default, Share Mix QR encodes the live
 * share URL, the QR follows the beat title, and the MIDI button still opens.
 *
 *   npm run build && npm run preview
 *   npx playwright install chromium
 *   node scripts/verify-share-qr.mjs
 */
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs");
const jsQR = require("jsqr");

const base = process.env.MBIRA_PREVIEW_URL || "http://127.0.0.1:4173/Mbira-app/";
const errors = [];

function track(page, label) {
  page.on("pageerror", (error) => errors.push(`${label} pageerror: ${error.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`${label} console: ${msg.text()}`);
  });
}

function decodePng(buffer) {
  const png = PNG.sync.read(buffer);
  const pixels = new Uint8ClampedArray(png.data.buffer, png.data.byteOffset, png.data.byteLength);
  return jsQR(pixels, png.width, png.height, { inversionAttempts: "dontInvert" })?.data ?? null;
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
track(page, "desktop");

const fail = async (message) => {
  console.error(message);
  console.error(JSON.stringify({ errors }, null, 2));
  await browser.close();
  process.exit(1);
};

await page.goto(base, { waitUntil: "networkidle", timeout: 60000 });

const version = page.getByTestId("app-version");
await version.waitFor({ timeout: 20000 });
const versionText = (await version.innerText()).trim();
const versionData = await version.getAttribute("data-version");
if (versionText !== "v5.3") await fail(`version label was ${versionText}`);
if (versionData !== "5.3.1") await fail(`version data was ${versionData}`);

const song = page.getByRole("button", { name: "Mbavarira (Mavembe) (P2)" });
await song.waitFor({ timeout: 20000 });
const songBg = await song.evaluate((el) => getComputedStyle(el).backgroundColor);
if (songBg !== "rgb(180, 83, 9)") await fail(`Mbavarira was not selected (${songBg})`);
const voiceShown = await page.evaluate(() => {
  return [...document.querySelectorAll("span")].some((el) => {
    const text = el.textContent || "";
    if (!text.includes("Mbira (No Buzzer)")) return false;
    const style = getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden" && el.getClientRects().length > 0;
  });
});
if (!voiceShown) await fail("Classic Mbira (No Buzzer) label was not visible");
await page.getByRole("button", { name: "1 Mbira Board" }).waitFor();

await page.getByTestId("share-mix-button").click();
const panel = page.getByTestId("share-mix-panel");
await panel.waitFor();
const shareUrl = await page.getByTestId("share-mix-url").inputValue();
const qrUrl = await page.getByTestId("share-mix-qr").getAttribute("data-share-url");
if (!shareUrl.includes("mix=")) await fail(`share url missing mix payload: ${shareUrl}`);
if (qrUrl !== shareUrl) await fail(`qr attribute ${qrUrl} !== ${shareUrl}`);
const decoded = decodePng(await page.locator('[data-testid="share-mix-qr"] svg').screenshot());
if (decoded !== shareUrl) await fail(`qr decoded ${decoded} !== ${shareUrl}`);

await page.getByTestId("share-mix-title").fill("Midnight Mbavarira Groove");
await page.waitForFunction((previous) => {
  const input = document.querySelector('[data-testid="share-mix-url"]');
  const qr = document.querySelector('[data-testid="share-mix-qr"]');
  const title = document.querySelector('[data-testid="share-mix-title"]');
  return (
    title instanceof HTMLInputElement &&
    title.value === "Midnight Mbavarira Groove" &&
    input instanceof HTMLInputElement &&
    input.value !== previous &&
    qr?.getAttribute("data-share-url") === input.value
  );
}, shareUrl);
const titledUrl = await page.getByTestId("share-mix-url").inputValue();
if (titledUrl === shareUrl) await fail("beat title did not change the share url");
const titledQr = decodePng(await page.locator('[data-testid="share-mix-qr"] svg').screenshot());
if (titledQr !== titledUrl) await fail(`titled qr decoded ${titledQr} !== ${titledUrl}`);
const saveQr = page.getByTestId("share-mix-save-qr");
if ((await saveQr.innerText()).trim() !== "Save QR") await fail("Save QR button missing");

await page.getByRole("button", { name: "Close share mix" }).click();
await page.locator('[data-song-id="nyamaropa"]').click();
await page.getByTestId("share-mix-button").click();
await page.getByTestId("share-mix-panel").waitFor();
const songUrl = await page.getByTestId("share-mix-url").inputValue();
if (songUrl === titledUrl || songUrl === shareUrl) await fail(`song change did not update the share url: ${songUrl}`);
const songQr = decodePng(await page.locator('[data-testid="share-mix-qr"] svg').screenshot());
if (songQr !== songUrl) await fail(`song qr decoded ${songQr} !== ${songUrl}`);
await page.screenshot({ path: "/tmp/share-mix-qr.png", fullPage: false });
await page.getByRole("button", { name: "Close share mix" }).click();
await page.getByRole("button", { name: "MIDI", exact: true }).click();
await page.getByRole("region", { name: "MIDI Keyboard" }).waitFor();
await page.getByTestId("midi-strip").waitFor();

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
track(mobile, "mobile");
await mobile.goto(base, { waitUntil: "networkidle", timeout: 60000 });
await mobile.getByTestId("share-mix-button").click();
await mobile.getByTestId("share-mix-panel").waitFor();
const mobileUrl = await mobile.getByTestId("share-mix-url").inputValue();
const mobileDecoded = decodePng(await mobile.locator('[data-testid="share-mix-qr"] svg').screenshot());
if (mobileDecoded !== mobileUrl) await fail(`mobile qr decoded ${mobileDecoded} !== ${mobileUrl}`);
const layout = await mobile.getByTestId("share-mix-panel").evaluate((el) => {
  const style = getComputedStyle(el);
  const root = document.documentElement;
  return {
    overflowY: style.overflowY,
    scrolls: el.scrollHeight > el.clientHeight,
    scrollWidth: root.scrollWidth,
    clientWidth: root.clientWidth,
  };
});
if (layout.overflowY !== "auto" && layout.overflowY !== "scroll") {
  await fail(`share panel is not scrollable (${layout.overflowY})`);
}
if (!layout.scrolls) await fail(`share panel did not overflow to scroll ${JSON.stringify(layout)}`);
if (layout.scrollWidth > layout.clientWidth + 2) await fail(`mobile page overflowed ${JSON.stringify(layout)}`);

await mobile.getByRole("button", { name: "Close share mix" }).click();
await mobile.getByRole("button", { name: "MIDI", exact: true }).click();
await mobile.getByRole("region", { name: "MIDI Keyboard" }).waitFor();

if (errors.length) await fail(`Console or page errors:\n${errors.join("\n")}`);

console.log(
  JSON.stringify(
    {
      ok: true,
      version: versionData,
      shareUrl,
      titledUrl,
      songUrl,
      decoded,
      titledQr,
      songQr,
      mobileDecoded,
      layout,
      errors,
    },
    null,
    2
  )
);
await browser.close();
