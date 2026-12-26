import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { APP_VERSION, APP_VERSION_LABEL } from "./appVersion.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const sw = readFileSync(join(root, "public/sw.js"), "utf8");
const main = readFileSync(join(root, "src/main.tsx"), "utf8");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string };

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

check("package.json version is 5.9.0", pkg.version === "5.9.0");
check("in-app version matches package.json", APP_VERSION === pkg.version && APP_VERSION_LABEL === "v5.9.0");
check("service worker cache is preview v5.9.5", sw.includes('const CACHE = "mbira-app-preview-v5.9.5";'));
check("service worker preserves preview folders", sw.includes("preview-"));
check("service worker skipWaiting", sw.includes("self.skipWaiting()"));
check("service worker clients.claim", sw.includes("self.clients.claim()"));
check("activate deletes old caches", /caches\.delete\(/.test(sw) && sw.includes("key !== CACHE"));
check("navigation is network-first", sw.includes('request.mode === "navigate"') && sw.includes('cache: "no-store"'));
check("preserved version paths are not swallowed", sw.includes("isPreservedVersionPath"));
check("registration bypasses HTTP cache of sw.js", main.includes('updateViaCache: "none"'));

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("shell cache tests passed");
