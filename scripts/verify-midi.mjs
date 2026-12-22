/**
 * Headless check of the production preview:
 * default Mbavarira / Mbira (No Buzzer) load, the MIDI Keyboard panel,
 * on-screen keys, and a mocked Web MIDI input.
 *
 * Run after `npm run build`, with vite preview on 127.0.0.1:4173
 * and playwright resolvable (NODE_PATH or a local install).
 */
import { chromium } from "playwright";

const base = process.env.MBIRA_PREVIEW_URL || "http://127.0.0.1:4173/Mbira-app/";
const errors = [];

function installMock(page) {
  return page.addInitScript(() => {
    const inputs = new Map();
    const outputs = new Map();
    const makePort = (id, name, type) => ({
      id,
      name,
      manufacturer: "Test",
      type,
      state: "connected",
      connection: "open",
      onmidimessage: null,
      onstatechange: null,
      send(data) {
        const bucket = (window.__midiSent ||= []);
        bucket.push(Array.from(data));
      },
    });
    const input = makePort("virt-25", "Virtual 25-Key MIDI Keyboard", "input");
    const output = makePort("virt-out", "Virtual MIDI Output", "output");
    inputs.set(input.id, input);
    outputs.set(output.id, output);
    const access = {
      inputs: {
        forEach(fn) {
          for (const [key, port] of inputs) fn(port, key);
        },
      },
      outputs: {
        forEach(fn) {
          for (const [key, port] of outputs) fn(port, key);
        },
      },
      onstatechange: null,
      sysexEnabled: false,
    };
    window.__midiInput = input;
    window.__midiAccess = access;
    navigator.requestMIDIAccess = async () => access;
  });
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
});
await installMock(page);

const fail = async (message) => {
  console.error(message);
  console.error(JSON.stringify({ errors }, null, 2));
  await browser.close();
  process.exit(1);
};

await page.goto(base, { waitUntil: "networkidle", timeout: 60000 });

const song = page.getByRole("button", { name: "Mbavarira (Mavembe) (P2)" });
await song.waitFor({ timeout: 20000 });
const songBg = await song.evaluate((el) => getComputedStyle(el).backgroundColor);
if (songBg !== "rgb(180, 83, 9)") {
  await fail(`Mbavarira was not the selected song (background ${songBg})`);
}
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
if ((await page.getByTestId("midi-strip").count()) !== 0) {
  await fail("MIDI Keyboard strip was open on the default load");
}
if ((await page.getByRole("region", { name: "MIDI Keyboard" }).count()) !== 0) {
  await fail("MIDI Keyboard panel was open on the default load");
}

const board = page.locator('svg[aria-label="Mbira 1 Kushaura Board"]');
await board.waitFor();

await page.getByRole("button", { name: "MIDI", exact: true }).click();
await page.getByRole("region", { name: "MIDI Keyboard" }).waitFor();
await page.getByTestId("midi-strip").waitFor();
const support = await page.getByRole("status").innerText();
if (/not available/i.test(support)) {
  await fail(`Web MIDI mock was not visible to the page: ${support}`);
}

await page.evaluate(() => {
  window.__litLog = [];
  const tine = document.querySelector('[data-mbira-slot="1"][data-tine="R1"]');
  const obs = new MutationObserver(() => {
    window.__litLog.push(`${tine?.getAttribute("data-tine")}:${tine?.getAttribute("data-lit")}`);
  });
  if (tine) obs.observe(tine, { attributes: true, attributeFilter: ["data-lit"] });
  window.__litObs = obs;
});
await page.locator('[data-midi-key="60"]').click({ force: true, position: { x: 4, y: 70 } });
await page.waitForFunction(() =>
  (document.querySelector('[data-testid="midi-readout"]')?.textContent || "").includes("C4 (60) → R1 · vel 96")
);
const screen = await page.evaluate(() => ({
  readout: document.querySelector('[data-testid="midi-readout"]')?.textContent ?? "",
  litLog: window.__litLog,
}));
if (!screen.readout.includes("C4 (60) → R1 · vel 96")) {
  await fail(`On-screen key readout was ${JSON.stringify(screen)}`);
}
if (!screen.litLog.includes("R1:1")) await fail(`On-screen key did not light R1 (${JSON.stringify(screen)})`);

await page.getByRole("button", { name: "Connect MIDI" }).click();
await page.getByRole("button", { name: "MIDI Connected" }).waitFor();
const dot = await page.getByRole("button", { name: "MIDI", exact: true }).getAttribute("data-midi-connected");
if (dot !== "1") await fail(`MIDI status dot was ${dot}`);
const optionCount = await page.locator('select[aria-label="MIDI input"] option', { hasText: "Virtual 25-Key MIDI Keyboard" }).count();
if (optionCount !== 1) await fail("Virtual 25-Key MIDI Keyboard was not listed");
const allInputs = await page.locator('select[aria-label="MIDI input"]').inputValue();
if (allInputs !== "all") await fail(`Default input filter was ${allInputs}`);

const before = await board.boundingBox();
await page.evaluate(() => {
  window.__litLog = [];
  const tine = document.querySelector('[data-mbira-slot="1"][data-tine="R1"]');
  const obs = new MutationObserver(() => {
    window.__litLog.push(`${tine?.getAttribute("data-tine")}:${tine?.getAttribute("data-lit")}`);
  });
  if (tine) obs.observe(tine, { attributes: true, attributeFilter: ["data-lit"] });
  const port = window.__midiInput;
  if (typeof port.onmidimessage !== "function") {
    window.__midiMissing = true;
    return;
  }
  port.onmidimessage({ data: new Uint8Array([0x90, 60, 96]) });
});
await page.waitForFunction(() => {
  const readout = document.querySelector('[data-testid="midi-readout"]')?.textContent || "";
  const lit = document.querySelector('[data-mbira-slot="1"][data-tine="R1"]')?.getAttribute("data-lit");
  return readout === "C4 (60) → R1 · vel 96" && (lit === "1" || (window.__litLog || []).includes("R1:1"));
});
const incomingOn = await page.evaluate(() => ({
  readout: document.querySelector('[data-testid="midi-readout"]')?.textContent ?? "",
  lit: document.querySelector('[data-mbira-slot="1"][data-tine="R1"]')?.getAttribute("data-lit"),
  litLog: window.__litLog,
  missing: window.__midiMissing === true,
}));
if (incomingOn.missing) await fail("Mock MIDI input never received an onmidimessage handler");
if (incomingOn.readout !== "C4 (60) → R1 · vel 96") {
  await fail(`MIDI input readout was ${JSON.stringify(incomingOn.readout)}`);
}
if (incomingOn.lit !== "1" && !incomingOn.litLog.includes("R1:1")) {
  await fail(`MIDI input did not light R1 (${JSON.stringify(incomingOn)})`);
}
await page.evaluate(() => {
  const port = window.__midiInput;
  port.onmidimessage?.({ data: new Uint8Array([0x80, 60, 0]) });
  port.onmidimessage?.({ data: new Uint8Array([0xb0, 64, 127]) });
  port.onmidimessage?.({ data: new Uint8Array([0xb0, 64, 0]) });
  port.onmidimessage?.({ data: new Uint8Array([0xb0, 123, 0]) });
});
await page.waitForFunction(
  () => (document.querySelector('[data-testid="midi-readout"]')?.textContent || "") === "All notes off"
);
const incoming = { ...incomingOn, afterOff: "All notes off" };

const after = await board.boundingBox();
if (!before || !after) await fail("Mbira board box was missing");
const sameBox =
  before.x === after.x && before.y === after.y && before.width === after.width && before.height === after.height;
if (!sameBox) await fail(`Board layout shifted ${JSON.stringify({ before, after })}`);

await page.evaluate(() => {
  window.__litLog = [];
  const tine = document.querySelector('[data-mbira-slot="1"][data-tine="B7"]');
  const obs = new MutationObserver(() => {
    window.__litLog.push(`${tine?.getAttribute("data-tine")}:${tine?.getAttribute("data-lit")}`);
  });
  if (tine) obs.observe(tine, { attributes: true, attributeFilter: ["data-lit"] });
});
await page.getByRole("button", { name: "22-Key Compact MIDI" }).click();
await page.locator('[data-midi-key="48"]').click({ force: true, position: { x: 4, y: 70 } });
await page.waitForFunction(() =>
  (document.querySelector('[data-testid="midi-readout"]')?.textContent || "").includes("C3 (48) → B7 · vel 96")
);
const compact = await page.evaluate(() => ({
  readout: document.querySelector('[data-testid="midi-readout"]')?.textContent ?? "",
  litLog: window.__litLog,
}));
if (!compact.readout.includes("C3 (48) → B7 · vel 96")) {
  await fail(`Compact mapping readout was ${JSON.stringify(compact)}`);
}
if (!compact.litLog.includes("B7:1")) await fail(`Compact mapping did not light B7 (${JSON.stringify(compact)})`);

const bodyText = await page.locator("body").innerText();
if (/mini player/i.test(bodyText)) await fail("UI contains Mini Player");

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on("pageerror", (error) => errors.push(`mobile pageerror: ${error.message}`));
mobile.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`mobile console: ${msg.text()}`);
});
await installMock(mobile);
await mobile.goto(base, { waitUntil: "networkidle", timeout: 60000 });
await mobile.getByRole("button", { name: "MIDI", exact: true }).click();
await mobile.getByTestId("midi-strip").waitFor();
const overflow = await mobile.evaluate(() => {
  const root = document.documentElement;
  return { scrollWidth: root.scrollWidth, clientWidth: root.clientWidth };
});
if (overflow.scrollWidth > overflow.clientWidth + 2) {
  await fail(`Mobile layout overflowed ${JSON.stringify(overflow)}`);
}
const touchAction = await mobile
  .locator('svg[aria-label="Mbira 1 Kushaura Board"]')
  .evaluate((el) => getComputedStyle(el).touchAction);
if (touchAction !== "pan-y") await fail(`Board touch-action changed to ${touchAction}`);

if (errors.length) await fail(`Console or page errors:\n${errors.join("\n")}`);

console.log(
  JSON.stringify(
    {
      ok: true,
      songBackground: songBg,
      screen,
      incoming,
      compact,
      board: after,
      mobile: { overflow, touchAction },
      errors,
    },
    null,
    2
  )
);
await browser.close();
