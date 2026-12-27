import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  BASE_APPLICATION_ID,
  apkFileName,
  applicationIdForVersion,
  assertSideBySideSafe,
  displayVersionLabel,
  launcherLabel,
  patchCapacitorConfig,
  readCapacitorAppName,
  resolveStandaloneIdentity,
  sanitizeApplicationIdSegment,
  versionCodeForTag,
  versionNameForTag,
} from "./androidStandaloneIdentity.mjs";

let failed = 0;

function check(name, cond) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function throws(name, fn) {
  try {
    fn();
    check(name, false);
  } catch {
    check(name, true);
  }
}

const APPLICATION_ID_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z][a-zA-Z0-9_]*)+$/;

const cases = [
  ["v1.0", "v1_0"],
  ["v1.0.0", "v1_0_0"],
  ["v0.1.0-dec19", "v0_1_0_hdec19"],
  ["v5.4.0", "v5_4_0"],
  ["v5.6.0", "v5_6_0"],
  ["v6.5.0", "v6_5_0"],
  ["v6.6.0", "v6_6_0"],
  ["preview-v6.5", "preview_hv6_5"],
  ["preview-v6.6", "preview_hv6_6"],
  ["v5.4", "v5_4"],
  ["5.6.0", "n5_6_0"],
  ["v5_4_0", "v5_u4_u0"],
];

for (const [input, expected] of cases) {
  const segment = sanitizeApplicationIdSegment(input);
  check(`${input} sanitizes to ${expected}`, segment === expected);
  check(`${input} segment starts with a letter`, /^[a-z]/.test(segment));
  check(`${input} segment is a Java identifier`, /^[a-z][a-z0-9_]*$/.test(segment));
  const applicationId = applicationIdForVersion(input);
  check(`${input} applicationId is valid`, APPLICATION_ID_PATTERN.test(applicationId));
  check(`${input} applicationId keeps the base id`, applicationId.startsWith(`${BASE_APPLICATION_ID}.`));
  check(`${input} no segment starts with a digit`, applicationId.split(".").every((part) => /^[A-Za-z]/.test(part)));
}

const uniqueInputs = ["v1.0", "v5.4.0", "v5.6.0", "v6.5.0", "v6.6.0", "v0.1.0-dec19", "preview-v6.5", "preview-v6.6", "v5_4_0", "v5-4-0", "v5.4-0"];
const seen = new Map();
for (const input of uniqueInputs) {
  const id = applicationIdForVersion(input);
  const previous = seen.get(id);
  check(`${input} does not collide with ${previous ?? "another tag"}`, previous === undefined);
  seen.set(id, input);
}

check("v5.4.0 and v5.4.0 with spaces match", applicationIdForVersion(" v5.4.0 ") === applicationIdForVersion("v5.4.0"));
check("uppercase tags sanitize the same as lowercase", applicationIdForVersion("V5.4.0") === applicationIdForVersion("v5.4.0"));

throws("empty version tag is rejected", () => sanitizeApplicationIdSegment(""));
throws("punctuation-only version tag is rejected", () => sanitizeApplicationIdSegment("..."));

check("v5.6.0 label stays v5.6.0", displayVersionLabel("v5.6.0") === "v5.6.0");
check("optional version_label wins", displayVersionLabel("v5.6.0", "v5.6") === "v5.6");
check("bare numeric label gets a v prefix", displayVersionLabel("5.6.0") === "v5.6.0");
check(
  "Playable Mbira launcher label includes the version",
  launcherLabel("Playable Mbira", "v5.4.0") === "Playable Mbira v5.4.0",
);
check(
  "Mbira Bliss launcher label includes the version",
  launcherLabel("Mbira Bliss", "v5.6.0") === "Mbira Bliss v5.6.0",
);
check(
  "launcher label does not duplicate an existing version suffix",
  launcherLabel("Playable Mbira v5.4.0", "v5.4.0") === "Playable Mbira v5.4.0",
);

const configDir = mkdtempSync(join(tmpdir(), "mbira-identity-"));
const quotedConfig = join(configDir, "quoted.config.ts");
writeFileSync(
  quotedConfig,
  `const config = {\n  appId: "com.starmother.mbiraapp",\n  appName: "Playable Mbira",\n};\n`,
);
check("quoted config app name", readCapacitorAppName(quotedConfig) === "Playable Mbira");
patchCapacitorConfig(quotedConfig, resolveStandaloneIdentity({ versionTag: "v5.4.0", baseAppName: "Playable Mbira" }));
check("quoted config is stamped with unique appId", readFileSync(quotedConfig, "utf8").includes("com.starmother.mbiraapp.v5_4_0"));
check("quoted config is stamped with versioned label", readFileSync(quotedConfig, "utf8").includes("Playable Mbira v5.4.0"));

const envConfig = join(configDir, "env.config.ts");
writeFileSync(
  envConfig,
  `const config = {\n  appId: process.env.MBIRA_ANDROID_APPLICATION_ID || "com.starmother.mbiraapp",\n  appName: process.env.MBIRA_ANDROID_APP_NAME || "Mbira Bliss",\n};\n`,
);
check("env-style config app name", readCapacitorAppName(envConfig) === "Mbira Bliss");
patchCapacitorConfig(envConfig, resolveStandaloneIdentity({ versionTag: "v5.6.0", baseAppName: readCapacitorAppName(envConfig) }));
check("env-style config is stamped with unique appId", readFileSync(envConfig, "utf8").includes('appId: "com.starmother.mbiraapp.v5_6_0"'));
check("env-style config is stamped with versioned label", readFileSync(envConfig, "utf8").includes('appName: "Mbira Bliss v5.6.0"'));
check("versionName drops the leading v", versionNameForTag("v5.6.0") === "5.6.0");
check("dec19 versionName keeps the suffix", versionNameForTag("v0.1.0-dec19") === "0.1.0-dec19");
check("v5.6.0 versionCode is stable", versionCodeForTag("v5.6.0") === 5_006_000);
check("v0.1.0-dec19 versionCode uses numeric parts", versionCodeForTag("v0.1.0-dec19") === 1_000);
check("preview-v6.5 versionCode uses numeric parts", versionCodeForTag("preview-v6.5") === 6_005_000);
check("v1.0 versionCode is stable", versionCodeForTag("v1.0") === 1_000_000);

check("default apk name", apkFileName("v5.6.0") === "Mbira-app-v5.6.0.apk");
check("standalone apk name", apkFileName("v5.6.0", { standalone: true }) === "Mbira-app-v5.6.0-standalone.apk");

const v54 = resolveStandaloneIdentity({ versionTag: "v5.4.0", baseAppName: "Playable Mbira" });
const v56 = resolveStandaloneIdentity({ versionTag: "v5.6.0", baseAppName: "Mbira Bliss" });
check("resolved v5.4 applicationId", v54.applicationId === "com.starmother.mbiraapp.v5_4_0");
check("resolved v5.6 applicationId", v56.applicationId === "com.starmother.mbiraapp.v5_6_0");
check("resolved v5.4 label", v54.appName === "Playable Mbira v5.4.0");
check("resolved v5.6 label", v56.appName === "Mbira Bliss v5.6.0");
check("resolved FileProvider authority follows applicationId", v54.fileProviderAuthority === `${v54.applicationId}.fileprovider`);
check("resolved URL scheme follows applicationId", v56.urlScheme === v56.applicationId);

assertSideBySideSafe(
  {
    applicationId: v54.applicationId,
    label: v54.appName,
    urlScheme: v54.urlScheme,
    authorities: ["${applicationId}.fileprovider"],
  },
  {
    applicationId: v56.applicationId,
    label: v56.appName,
    urlScheme: v56.urlScheme,
    authorities: ["${applicationId}.fileprovider"],
  },
);
check("distinct versions are side-by-side safe", true);

throws("shared applicationId is rejected", () =>
  assertSideBySideSafe(
    { applicationId: BASE_APPLICATION_ID, label: "Playable Mbira v1.0", urlScheme: "a", authorities: ["a.fileprovider"] },
    { applicationId: BASE_APPLICATION_ID, label: "Playable Mbira v5.0", urlScheme: "b", authorities: ["b.fileprovider"] },
  ),
);
throws("shared provider authority is rejected", () =>
  assertSideBySideSafe(
    {
      applicationId: "com.starmother.mbiraapp.v1_0",
      label: "Playable Mbira v1.0",
      urlScheme: "com.starmother.mbiraapp.v1_0",
      authorities: ["com.starmother.mbiraapp.fileprovider"],
    },
    {
      applicationId: "com.starmother.mbiraapp.v5_0",
      label: "Playable Mbira v5.0",
      urlScheme: "com.starmother.mbiraapp.v5_0",
      authorities: ["com.starmother.mbiraapp.fileprovider"],
    },
  ),
);

if (failed > 0) {
  throw new Error(`${failed} androidStandaloneIdentity test${failed === 1 ? "" : "s"} failed`);
}
console.log("androidStandaloneIdentity tests passed");
