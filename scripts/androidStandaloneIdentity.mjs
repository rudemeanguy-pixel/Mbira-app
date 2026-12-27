#!/usr/bin/env node
/**
 * Side-by-side Android APK identity helpers.
 *
 * Every versioned APK gets its own applicationId, launcher label, URL scheme,
 * versionName, and versionCode so Android installs it as a separate app.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const BASE_APPLICATION_ID = "com.starmother.mbiraapp";
export const DEFAULT_APP_NAME = "Mbira Bliss";

const JAVA_RESERVED = new Set([
  "abstract",
  "assert",
  "boolean",
  "break",
  "byte",
  "case",
  "catch",
  "char",
  "class",
  "const",
  "continue",
  "default",
  "do",
  "double",
  "else",
  "enum",
  "extends",
  "final",
  "finally",
  "float",
  "for",
  "goto",
  "if",
  "implements",
  "import",
  "instanceof",
  "int",
  "interface",
  "long",
  "native",
  "new",
  "package",
  "private",
  "protected",
  "public",
  "return",
  "short",
  "static",
  "strictfp",
  "super",
  "switch",
  "synchronized",
  "this",
  "throw",
  "throws",
  "transient",
  "try",
  "void",
  "volatile",
  "while",
  "true",
  "false",
  "null",
]);

const APPLICATION_ID_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]*(?:\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
const SEGMENT_PATTERN = /^[a-z][a-z0-9_]*$/;

export function sanitizeApplicationIdSegment(versionTag) {
  const raw = String(versionTag ?? "").trim();
  if (!raw) {
    throw new Error("version tag is required to build an Android applicationId segment");
  }

  let segment = "";
  for (const char of raw.toLowerCase()) {
    if (/[a-z0-9]/.test(char)) {
      segment += char;
    } else if (char === ".") {
      segment += "_";
    } else if (char === "-") {
      segment += "_h";
    } else if (char === "_") {
      segment += "_u";
    } else {
      segment += `_x${char.charCodeAt(0).toString(16)}`;
    }
  }

  segment = segment.replace(/_+$/g, "");
  if (!segment) {
    throw new Error(`version tag "${raw}" does not contain any Android-safe characters`);
  }
  if (/^[0-9]/.test(segment)) {
    segment = `n${segment}`;
  }
  if (JAVA_RESERVED.has(segment)) {
    segment = `id_${segment}`;
  }
  if (!SEGMENT_PATTERN.test(segment)) {
    throw new Error(`sanitized segment "${segment}" is not a valid Android identifier`);
  }
  return segment;
}

export function applicationIdForVersion(versionTag, baseId = BASE_APPLICATION_ID) {
  const applicationId = `${baseId}.${sanitizeApplicationIdSegment(versionTag)}`;
  if (!APPLICATION_ID_PATTERN.test(applicationId)) {
    throw new Error(`invalid applicationId "${applicationId}"`);
  }
  return applicationId;
}

export function displayVersionLabel(versionTag, versionLabel) {
  const label = String(versionLabel ?? "").trim() || String(versionTag ?? "").trim();
  if (!label) {
    throw new Error("version label is required");
  }
  return label.startsWith("v") || label.startsWith("V") ? label : `v${label}`;
}

export function stripVersionSuffix(baseAppName) {
  return String(baseAppName ?? "")
    .trim()
    .replace(/\s+v[A-Za-z0-9._-]+$/i, "")
    .trim();
}

export function launcherLabel(baseAppName, versionTag, versionLabel) {
  const name = stripVersionSuffix(baseAppName) || DEFAULT_APP_NAME;
  return `${name} ${displayVersionLabel(versionTag, versionLabel)}`;
}

export function versionNameForTag(versionTag, versionLabel) {
  const label = displayVersionLabel(versionTag, versionLabel);
  return label.replace(/^[vV]/, "") || label;
}

export function versionCodeForTag(versionTag) {
  const raw = String(versionTag ?? "").trim();
  const numeric = raw.match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  if (numeric) {
    const major = Number(numeric[1]);
    const minor = Number(numeric[2] ?? 0);
    const patch = Number(numeric[3] ?? 0);
    if (major <= 2099 && minor <= 999 && patch <= 999) {
      const code = major * 1_000_000 + minor * 1_000 + patch;
      if (code > 0) {
        return code;
      }
    }
  }
  const digest = createHash("sha256").update(raw.toLowerCase()).digest();
  return 1_800_000_000 + (digest.readUInt32BE(0) % 200_000_000);
}

export function apkFileName(versionTag, { standalone = false } = {}) {
  const tag = String(versionTag ?? "").trim();
  if (!tag) {
    throw new Error("version tag is required for the APK filename");
  }
  return standalone ? `Mbira-app-${tag}-standalone.apk` : `Mbira-app-${tag}.apk`;
}

export function resolveStandaloneIdentity({
  versionTag,
  versionLabel,
  baseAppName,
  baseApplicationId = BASE_APPLICATION_ID,
  standaloneApk = false,
} = {}) {
  const tag = String(versionTag ?? "").trim();
  if (!tag) {
    throw new Error("versionTag is required");
  }
  const applicationId = applicationIdForVersion(tag, baseApplicationId);
  const appName = launcherLabel(baseAppName, tag, versionLabel);
  return {
    versionTag: tag,
    versionLabel: displayVersionLabel(tag, versionLabel),
    baseAppName: String(baseAppName ?? "").trim() || DEFAULT_APP_NAME,
    applicationId,
    appName,
    versionName: versionNameForTag(tag, versionLabel),
    versionCode: versionCodeForTag(tag),
    urlScheme: applicationId,
    fileProviderAuthority: `${applicationId}.fileprovider`,
    apkName: apkFileName(tag, { standalone: standaloneApk }),
    segment: sanitizeApplicationIdSegment(tag),
  };
}

function quotedValues(text) {
  return [...String(text).matchAll(/["']([^"']+)["']/g)].map((match) => match[1]);
}

export function readCapacitorAppName(configPath) {
  if (!existsSync(configPath)) {
    return DEFAULT_APP_NAME;
  }
  const text = readFileSync(configPath, "utf8");
  const line = text.split(/\r?\n/).find((entry) => /appName\s*:/.test(entry));
  const values = quotedValues(line ?? "");
  const name = values.at(-1)?.trim();
  return stripVersionSuffix(name) || DEFAULT_APP_NAME;
}

function replaceConfigAssignment(text, key, value) {
  const pattern = new RegExp(`(${key}\\s*:\\s*)([^,\\n]+)`);
  if (!pattern.test(text)) {
    throw new Error(`Capacitor config is missing ${key}`);
  }
  return text.replace(pattern, `$1${JSON.stringify(value)}`);
}

export function patchCapacitorConfig(configPath, identity) {
  if (!existsSync(configPath)) {
    throw new Error(`Capacitor config not found: ${configPath}`);
  }
  let text = readFileSync(configPath, "utf8");
  text = replaceConfigAssignment(text, "appId", identity.applicationId);
  text = replaceConfigAssignment(text, "appName", identity.appName);
  if (!text.includes(identity.applicationId) || !text.includes(identity.appName)) {
    throw new Error(`Failed to stamp side-by-side identity into ${configPath}`);
  }
  writeFileSync(configPath, text);
}

function walkFiles(root, predicate, found = []) {
  if (!existsSync(root)) {
    return found;
  }
  for (const entry of readdirSync(root)) {
    const full = join(root, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      if (entry === "build" || entry === ".gradle" || entry === "node_modules") {
        continue;
      }
      walkFiles(full, predicate, found);
    } else if (predicate(full)) {
      found.push(full);
    }
  }
  return found;
}

function replaceAll(text, pattern, replacement) {
  return text.replace(pattern, replacement);
}

export function patchAndroidProject(androidDir, identity) {
  const appDir = join(androidDir, "app");
  if (!existsSync(appDir)) {
    throw new Error(`Android app module not found: ${appDir}`);
  }

  const gradlePath = join(appDir, "build.gradle");
  if (!existsSync(gradlePath)) {
    throw new Error(`Missing ${gradlePath}`);
  }
  let gradle = readFileSync(gradlePath, "utf8");
  if (!/applicationId\s+["'][^"']+["']/.test(gradle)) {
    throw new Error(`applicationId not found in ${gradlePath}`);
  }
  gradle = replaceAll(gradle, /applicationId\s+["'][^"']+["']/, `applicationId "${identity.applicationId}"`);
  if (/versionCode\s+\d+/.test(gradle)) {
    gradle = replaceAll(gradle, /versionCode\s+\d+/, `versionCode ${identity.versionCode}`);
  } else {
    gradle = gradle.replace(/applicationId\s+"[^"]+"/, `applicationId "${identity.applicationId}"\n        versionCode ${identity.versionCode}`);
  }
  if (/versionName\s+["'][^"']*["']/.test(gradle)) {
    gradle = replaceAll(gradle, /versionName\s+["'][^"']*["']/, `versionName "${identity.versionName}"`);
  } else {
    gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${identity.versionCode}\n        versionName "${identity.versionName}"`);
  }
  writeFileSync(gradlePath, gradle);

  const xmlFiles = walkFiles(join(appDir, "src"), (file) => file.endsWith(".xml"));
  for (const file of xmlFiles) {
    let xml = readFileSync(file, "utf8");
    const original = xml;
    xml = xml.replace(/android:authorities="([^"]+)"/g, (match, authority) => {
      if (authority.includes("${applicationId}")) {
        return match;
      }
      if (authority.includes("fileprovider") || authority.startsWith(BASE_APPLICATION_ID)) {
        return `android:authorities="${identity.fileProviderAuthority}"`;
      }
      return match;
    });
    xml = xml.replace(/android:scheme="([^"]+)"/g, (match, scheme) => {
      if (scheme === "http" || scheme === "https" || scheme.includes("${applicationId}")) {
        return match;
      }
      if (scheme === BASE_APPLICATION_ID || scheme.startsWith(`${BASE_APPLICATION_ID}.`)) {
        return `android:scheme="${identity.urlScheme}"`;
      }
      return match;
    });
    if (xml !== original) {
      writeFileSync(file, xml);
    }
  }

  const stringsPath = join(appDir, "src/main/res/values/strings.xml");
  if (!existsSync(stringsPath)) {
    throw new Error(`Missing ${stringsPath}`);
  }
  let strings = readFileSync(stringsPath, "utf8");
  const escapedName = identity.appName.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/'/g, "\\'");
  strings = strings.replace(
    /<string name="app_name">[^<]*<\/string>/,
    `<string name="app_name">${escapedName}</string>`,
  );
  strings = strings.replace(
    /<string name="title_activity_main">[^<]*<\/string>/,
    `<string name="title_activity_main">${escapedName}</string>`,
  );
  if (/<string name="package_name">/.test(strings)) {
    strings = strings.replace(
      /<string name="package_name">[^<]*<\/string>/,
      `<string name="package_name">${identity.applicationId}</string>`,
    );
  }
  if (/<string name="custom_url_scheme">/.test(strings)) {
    strings = strings.replace(
      /<string name="custom_url_scheme">[^<]*<\/string>/,
      `<string name="custom_url_scheme">${identity.urlScheme}</string>`,
    );
  }
  writeFileSync(stringsPath, strings);

  const capacitorJsonCandidates = [
    join(appDir, "src/main/assets/capacitor.config.json"),
    join(androidDir, "app/src/main/assets/capacitor.config.json"),
  ];
  for (const jsonPath of capacitorJsonCandidates) {
    if (!existsSync(jsonPath)) {
      continue;
    }
    const config = JSON.parse(readFileSync(jsonPath, "utf8"));
    config.appId = identity.applicationId;
    config.appName = identity.appName;
    writeFileSync(jsonPath, `${JSON.stringify(config, null, "\t")}\n`);
  }
}

export function inspectAndroidProject(androidDir) {
  const gradle = readFileSync(join(androidDir, "app/build.gradle"), "utf8");
  const manifest = readFileSync(join(androidDir, "app/src/main/AndroidManifest.xml"), "utf8");
  const strings = readFileSync(join(androidDir, "app/src/main/res/values/strings.xml"), "utf8");
  const applicationId = gradle.match(/applicationId\s+["']([^"']+)["']/)?.[1] ?? "";
  const versionCode = Number(gradle.match(/versionCode\s+(\d+)/)?.[1] ?? 0);
  const versionName = gradle.match(/versionName\s+["']([^"']+)["']/)?.[1] ?? "";
  const label = strings.match(/<string name="app_name">([^<]*)<\/string>/)?.[1] ?? "";
  const urlScheme = strings.match(/<string name="custom_url_scheme">([^<]*)<\/string>/)?.[1] ?? "";
  const authorities = [...manifest.matchAll(/android:authorities="([^"]+)"/g)].map((match) => match[1]);
  return { applicationId, versionCode, versionName, label, urlScheme, authorities, manifest, gradle, strings };
}

export function assertSideBySideSafe(left, right) {
  if (!left.applicationId || !right.applicationId) {
    throw new Error("both APKs must declare an applicationId");
  }
  if (left.applicationId === right.applicationId) {
    throw new Error(`applicationId collision: ${left.applicationId}`);
  }
  if (left.label === right.label) {
    throw new Error(`launcher label collision: ${left.label}`);
  }
  const leftAuthorities = new Set(left.authorities.map((value) => value.replaceAll("${applicationId}", left.applicationId)));
  const rightAuthorities = new Set(right.authorities.map((value) => value.replaceAll("${applicationId}", right.applicationId)));
  for (const authority of leftAuthorities) {
    if (rightAuthorities.has(authority)) {
      throw new Error(`FileProvider authority collision: ${authority}`);
    }
  }
  if (left.urlScheme && right.urlScheme && left.urlScheme === right.urlScheme) {
    throw new Error(`URL scheme collision: ${left.urlScheme}`);
  }
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        args[key] = true;
      } else {
        args[key] = next;
        i += 1;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function identityFromArgs(args, configPath) {
  const baseAppName = args["base-app-name"] || (configPath ? readCapacitorAppName(configPath) : DEFAULT_APP_NAME);
  return resolveStandaloneIdentity({
    versionTag: args["version-tag"],
    versionLabel: args["version-label"],
    baseAppName,
    standaloneApk: Boolean(args.standalone),
  });
}

function printJson(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0] ?? "resolve";
  const configPath = resolve(args.config ?? "capacitor.config.ts");

  if (command === "resolve") {
    printJson(identityFromArgs(args, existsSync(configPath) ? configPath : undefined));
    return;
  }

  if (command === "patch-capacitor") {
    const identity = identityFromArgs(args, configPath);
    patchCapacitorConfig(configPath, identity);
    printJson(identity);
    return;
  }

  if (command === "patch-android") {
    const identity = identityFromArgs(args, existsSync(configPath) ? configPath : undefined);
    patchAndroidProject(resolve(args["android-dir"] ?? "android"), identity);
    printJson(identity);
    return;
  }

  if (command === "inspect-android") {
    printJson(inspectAndroidProject(resolve(args["android-dir"] ?? "android")));
    return;
  }

  throw new Error(`unknown command "${command}"`);
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isDirectRun) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}

// Keep a named export surface for the workflow and tests.
export const identityScriptDir = dirname(fileURLToPath(import.meta.url));
