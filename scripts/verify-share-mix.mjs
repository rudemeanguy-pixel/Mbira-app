// Headless check for Share Mix. Requires `playwright` and Chromium:
//   npx playwright install chromium && node scripts/verify-share-mix.mjs
import { chromium } from "playwright";

const base = process.env.SHARE_BASE_URL ?? "http://127.0.0.1:4173/Mbira-app/";

function track(page, label, bucket) {
  page.on("pageerror", (error) => bucket.push(`${label} pageerror: ${error.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(`${label} console: ${msg.text()}`);
  });
}

async function snapshot(page) {
  return page.locator('[data-testid="mix-snapshot"]').evaluate((el) => ({
    song: el.getAttribute("data-song"),
    tuning: el.getAttribute("data-tuning"),
    root: el.getAttribute("data-root"),
    bpm: el.getAttribute("data-bpm"),
    mode: el.getAttribute("data-mode"),
    voice1: el.getAttribute("data-voice1"),
    m1Vol: el.getAttribute("data-m1-vol"),
    m2On: el.getAttribute("data-m2-on"),
    m2Vol: el.getAttribute("data-m2-vol"),
    m2Voice: el.getAttribute("data-m2-voice"),
    m2Song: el.getAttribute("data-m2-song"),
    m3On: el.getAttribute("data-m3-on"),
    m3Voice: el.getAttribute("data-m3-voice"),
    m4On: el.getAttribute("data-m4-on"),
    m4Voice: el.getAttribute("data-m4-voice"),
    m5On: el.getAttribute("data-m5-on"),
    m5Voice: el.getAttribute("data-m5-voice"),
    m6On: el.getAttribute("data-m6-on"),
    m6Voice: el.getAttribute("data-m6-voice"),
    hosho: el.getAttribute("data-hosho"),
    hoshoVol: el.getAttribute("data-hosho-vol"),
    hoshoPattern: el.getAttribute("data-hosho-pattern"),
    hz: el.getAttribute("data-hz"),
  }));
}

const browser = await chromium.launch({ headless: true });
const errors = [];
const context = await browser.newContext();
const page = await context.newPage();
track(page, "edit", errors);
await page.goto(base, { waitUntil: "networkidle", timeout: 60000 });
await page.locator('[data-testid="mix-snapshot"]').waitFor({ state: "attached", timeout: 30000 });

const fresh = await snapshot(page);
const bannerCount = await page.locator('[data-testid="shared-mix-banner"]').count();
const pressed = await page.locator('[data-song-id="mbavarira"]').getAttribute("aria-pressed");
const voiceLabel = await page.locator('select[aria-label="Mbira 1 Instrument Sound"] option:checked').textContent();
if (bannerCount !== 0) errors.push("default load showed a shared-mix banner");
if (pressed !== "true") errors.push(`default song was not pressed: ${pressed}`);
if (!voiceLabel?.includes("No Buzzer")) errors.push(`default voice label: ${voiceLabel}`);
const expectedFresh = {
  song: "mbavarira",
  tuning: "gandanga",
  root: "A",
  bpm: "105",
  voice1: "mbira_clean",
  m2On: "0",
  m2Vol: "0",
  m3On: "0",
  m4On: "0",
  m5On: "0",
  m6On: "0",
  hosho: "0",
  hoshoPattern: "classic",
};
for (const [key, value] of Object.entries(expectedFresh)) {
  if (fresh[key] !== value) errors.push(`default ${key}: ${fresh[key]} !== ${value}`);
}

await page.locator('[data-song-id="nyamaropa"]').click();
const faster = page.getByTestId("bpm-readout").locator("xpath=..").getByRole("button", { name: "+ Faster" });
await faster.click();
await faster.click();
await page.locator('select[aria-label="Mbira 1 Instrument Sound"]').selectOption("timbila");
await page.getByRole("switch", { name: "Toggle M2 Kutsinhira" }).click();
await page.locator('select[aria-label="Mbira 2 Instrument Sound"]').selectOption("marimba");
await page.locator('select[aria-label="Mbira 2 Song (Cross-Tuning Interlock)"]').selectOption({ index: 1 });
for (const voice of ["timbila", "guitar", "balafon", "kora"]) {
  await page.getByRole("button", { name: /Add Mbira/ }).click();
  const slot = voice === "timbila" ? 3 : voice === "guitar" ? 4 : voice === "balafon" ? 5 : 6;
  await page.locator(`select[aria-label="Mbira ${slot} Instrument Sound"]`).selectOption(voice);
}
await page.getByTestId("hosho-toggle").click();
await page.locator('[data-hosho-pattern-option="driving"]').first().click();
await page.locator('[data-testid="reference-pitch-432"]').click();

const edited = await snapshot(page);
await page.getByTestId("share-mix-button").click();
await page.getByTestId("share-mix-title").fill("Midnight Mbavarira Groove");
const shareUrl = await page.getByTestId("share-mix-url").inputValue();
await page.getByTestId("share-mix-copy").click();
await page.getByTestId("share-mix-status").filter({ hasText: "Link copied!" }).waitFor({ timeout: 5000 });
await page.getByTestId("share-mix-save").click();
await page.getByRole("button", { name: "Delete Midnight Mbavarira Groove" }).waitFor({ timeout: 5000 });
await page.getByRole("button", { name: "Delete Midnight Mbavarira Groove" }).click();
await page.getByTestId("share-mix-paste").fill("not a link");
await page.getByTestId("share-mix-load").click();
await page.getByTestId("share-mix-status").filter({ hasText: "Paste a full shared link" }).waitFor({ timeout: 5000 });
await page.getByTestId("share-mix-paste").fill(shareUrl);
await page.getByTestId("share-mix-load").click();
await page.getByTestId("shared-mix-banner").filter({ hasText: "Midnight Mbavarira Groove" }).waitFor({ timeout: 5000 });
const payload = new URL(shareUrl).searchParams.get("mix") ?? "";
if (!shareUrl.includes("#mbira")) errors.push(`share url missing mbira hash: ${shareUrl}`);
if (payload.length < 20 || payload.length > 1800) errors.push(`payload length ${payload.length}`);
if (payload.includes("mbira_clean") || payload.includes("gandanga")) {
  errors.push("payload kept factory voice or tuning strings");
}

const restoredContext = await browser.newContext();
const restored = await restoredContext.newPage();
track(restored, "restore", errors);
await restored.goto(shareUrl, { waitUntil: "networkidle", timeout: 60000 });
await restored.locator('[data-testid="shared-mix-banner"]').waitFor({ timeout: 30000 });
const bannerText = await restored.locator('[data-testid="shared-mix-banner"]').innerText();
if (!bannerText.includes("Loaded shared mix: Midnight Mbavarira Groove — Tap Play")) {
  errors.push(`banner text: ${bannerText}`);
}
const again = await snapshot(restored);
for (const key of Object.keys(edited)) {
  if (again[key] !== edited[key]) errors.push(`restore ${key}: ${again[key]} !== ${edited[key]}`);
}
if (!restored.url().includes("mix=")) errors.push(`mix stripped after load: ${restored.url()}`);
if (!restored.url().includes("#mbira")) errors.push(`mbira tab not active: ${restored.url()}`);
const boxBefore = await restored.locator('[data-testid="shared-mix-banner"]').boundingBox();
await restored.getByTestId("shared-mix-play").click();
await restored.waitForTimeout(600);
const boxAfter = await restored.locator('[data-testid="shared-mix-banner"]').boundingBox();
if (!boxBefore || !boxAfter || Math.abs(boxBefore.height - boxAfter.height) > 1) {
  errors.push(`banner height moved ${boxBefore?.height} -> ${boxAfter?.height}`);
}
await restored.getByRole("button", { name: "Njari" }).click();
await restored.waitForTimeout(200);
if (!restored.url().includes("mix=")) errors.push(`hash sync stripped mix: ${restored.url()}`);

const hashUrl = new URL(shareUrl);
const token = hashUrl.searchParams.get("mix");
hashUrl.searchParams.delete("mix");
hashUrl.hash = `mbira?mix=${token}`;
const hashContext = await browser.newContext();
const hashPage = await hashContext.newPage();
track(hashPage, "hash", errors);
await hashPage.goto(hashUrl.toString(), { waitUntil: "networkidle", timeout: 60000 });
await hashPage.locator('[data-testid="shared-mix-banner"]').waitFor({ timeout: 30000 });
const fromHash = await snapshot(hashPage);
for (const key of Object.keys(edited)) {
  if (fromHash[key] !== edited[key]) errors.push(`hash ${key}: ${fromHash[key]} !== ${edited[key]}`);
}
if (!hashPage.url().includes("mix=")) errors.push(`hash form lost mix: ${hashPage.url()}`);

console.log(JSON.stringify({ fresh, edited, shareUrl, payloadLength: payload.length, bannerText }, null, 2));
await browser.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("playwright share-mix verification passed");
