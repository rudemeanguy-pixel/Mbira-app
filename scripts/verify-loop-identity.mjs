/**
 * Compare the current Playable Mbira loop WAVs with the v5.3.0 goldens.
 * Math.random is seeded so buzz/hosho noise is deterministic.
 *
 *   npm run build && npm run preview
 *   node scripts/verify-loop-identity.mjs
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const goldens = JSON.parse(readFileSync(join(root, "src/audio/songLoopGoldens.v530.json"), "utf8"));
const baseUrl = process.env.MBIRA_PREVIEW_URL || "http://127.0.0.1:4173/Mbira-app/";

const SEED_SRC = `(() => {
  let s = 0xC0FFEE >>> 0;
  Math.random = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
})();`;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function addMbiras(page, target) {
  for (let i = 0; i < 12; i++) {
    const text = await page.locator("text=/Mixing Station · (\\d+) Mbiras/").first().textContent();
    const n = Number((text || "").match(/(\d+) Mbiras/)?.[1] || "0");
    if (n >= target) return n;
    const btn = page.getByRole("button", { name: /\+ Add Mbira/ });
    if ((await btn.count()) === 0) return n;
    await btn.click();
    await sleep(50);
  }
}

async function currentWavUrl(page) {
  return page.evaluate(() => {
    const audio = document.querySelector("audio");
    return audio ? audio.getAttribute("src") || audio.src : "";
  });
}

async function waitForPreparedWav(page, timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const url = await currentWavUrl(page);
    if (url && url.startsWith("blob:")) return url;
    await sleep(100);
  }
  throw new Error("timed out waiting for prepared wav");
}

async function hashWav(page, url) {
  return page.evaluate(async (wavUrl) => {
    const res = await fetch(wavUrl);
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const pcm = bytes.subarray(44);
    const toHex = async (u8) => {
      const digest = await crypto.subtle.digest("SHA-256", u8);
      return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    };
    return {
      bytes: bytes.length,
      wavSha256: await toHex(bytes),
      pcmSha256: await toHex(pcm),
    };
  }, url);
}

async function configure(page, scenario) {
  if (scenario.guitars) {
    await page.locator('[data-song-id="karigamombe"]').click();
    await sleep(200);
  }
  if (scenario.mbiras > 1) {
    const m2 = page.getByRole("switch", { name: "Toggle M2 Kutsinhira" });
    if ((await m2.getAttribute("aria-checked")) !== "true") await m2.click();
    await addMbiras(page, scenario.mbiras);
  }
  if (scenario.highLines) {
    const btn = page.getByRole("button", { name: /Activate High Lines|High Lines on/ });
    if ((await btn.getAttribute("aria-pressed")) !== "true") await btn.click();
  }
  if (scenario.guitars) {
    const electric = page.getByRole("switch", { name: "Toggle Electric Guitar · chimurenga" });
    if (await electric.isDisabled()) throw new Error("guitars unavailable");
    if ((await electric.getAttribute("aria-checked")) !== "true") await electric.click();
    const acoustic = page.getByRole("switch", { name: "Toggle Acoustic Guitar · Tuku style" });
    if ((await acoustic.getAttribute("aria-checked")) !== "true") await acoustic.click();
  }
}

const browser = await chromium.launch({ headless: true });
let failed = 0;

for (const golden of goldens) {
  const context = await browser.newContext();
  await context.addInitScript(SEED_SRC);
  const page = await context.newPage();
  await page.goto(baseUrl, { waitUntil: "load" });
  await page.getByRole("button", { name: /PLAY / }).waitFor({ timeout: 30000 });
  await configure(page, golden);
  await sleep(500);
  const state = await page.evaluate(() => JSON.stringify(window.localStorage));
  await context.close();

  const context2 = await browser.newContext();
  await context2.addInitScript(SEED_SRC);
  const page2 = await context2.newPage();
  await page2.addInitScript((stored) => {
    const data = JSON.parse(stored);
    for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
  }, state);
  await page2.goto(baseUrl, { waitUntil: "load" });
  await page2.getByRole("button", { name: /PLAY / }).waitFor({ timeout: 30000 });
  if (golden.guitars) await sleep(1500);
  await waitForPreparedWav(page2);
  await sleep(golden.guitars ? 2000 : 400);
  let hash = null;
  for (let attempt = 0; attempt < 8 && !hash; attempt++) {
    const url = await currentWavUrl(page2);
    try {
      hash = await hashWav(page2, url);
    } catch {
      await sleep(250);
    }
  }
  if (!hash) throw new Error("could not hash prepared wav");
  const label = `${golden.mbiras} mbiras highLines=${golden.highLines} guitars=${golden.guitars}`;
  const ok = hash.wavSha256 === golden.wavSha256 && hash.pcmSha256 === golden.pcmSha256 && hash.bytes === golden.bytes;
  if (!ok) {
    failed += 1;
    console.error("FAIL", label, hash, "expected", golden.wavSha256, golden.pcmSha256);
  } else {
    console.log("ok", label);
  }
  await context2.close();
}

await browser.close();
if (failed) {
  console.error(`${failed} identity checks failed`);
  process.exit(1);
}
console.log("loop identity checks passed");
