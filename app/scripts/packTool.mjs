import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOFTWARE_ID = "antigravity-cli-control";
const EDITION = "cyberpunk";
const BASE_LOCALE = "en-GB";
const PACKS_DIR = path.resolve(APP_ROOT, "..", "packs", SOFTWARE_ID);
const LANGUAGES_JS = path.join(APP_ROOT, "public", "languages.js");
const REQUIRED_FILES = ["app-lang.json", "ext-lang.json", "default-slot-1.md", "manifest-meta.json"];
const ALL_FILES = ["pack-manifest.json", ...REQUIRED_FILES];
const META_KEYS = new Set(["schema_version", "locale", "name", "meta", "metadata"]);
const MD_TOKENS = ["agy_plan", "agy_run", "agy_sessions_list", "agy_usage", "@Antigravity CLI Control"];
const SNAKE_RE = /^[a-z][a-z0-9_]*$/;

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const readBuf = (f) => fs.readFileSync(f);
const readJson = (f) => JSON.parse(readBuf(f).toString("utf8").replace(/^\uFEFF/, ""));
const getVars = (s) => [...new Set([...String(s).matchAll(/\{([^{}\s]+)\}/g)].map((m) => m[1]))].sort().join(",");

function flattenKeys(obj, prefix = "", out = new Map(), isRoot = true) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (isRoot && META_KEYS.has(k)) continue;
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flattenKeys(v, key, out, false);
    else out.set(key, v);
  }
  return out;
}

function listLocales(arg) {
  if (arg !== "--all") return [arg];
  return fs.readdirSync(PACKS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
}

function loadRegisteredLocales() {
  const m = fs.readFileSync(LANGUAGES_JS, "utf8").match(/export\s+const\s+LANGUAGES\s*=\s*\[([\s\S]*?)\];/);
  return m ? new Set([...m[1].matchAll(/code\s*:\s*["']([^"']+)["']/g)].map((x) => x[1])) : new Set();
}

function compareMaps(label, baseMap, targetMap, errs) {
  for (const k of targetMap.keys()) {
    if (!k.split(".").every((seg) => SNAKE_RE.test(seg))) errs.push(`${label}: non-snake_case "${k}"`);
    if (!baseMap.has(k)) errs.push(`${label}: extra key "${k}"`);
  }
  for (const [k, baseVal] of baseMap.entries()) {
    if (!targetMap.has(k)) { errs.push(`${label}: missing key "${k}"`); continue; }
    const val = targetMap.get(k);
    if (typeof val !== "string" || !val.trim()) errs.push(`${label}: empty "${k}"`);
    else if (getVars(baseVal) !== getVars(val)) errs.push(`${label}: vars mismatch "${k}" ({${getVars(baseVal)}} vs {${getVars(val)}})`);
  }
}

function buildManifest(locale) {
  const dir = path.join(PACKS_DIR, locale);
  if (!fs.existsSync(dir)) throw new Error(`Pack folder not found: ${dir}`);
  const files = {};
  const parsed = {};
  for (const name of REQUIRED_FILES) {
    const full = path.join(dir, name);
    if (!fs.existsSync(full)) throw new Error(`[${locale}] Missing file: ${name}`);
    const buf = readBuf(full);
    if (name.endsWith(".json")) parsed[name] = JSON.parse(buf.toString("utf8").replace(/^\uFEFF/, ""));
    files[name] = { sha256: sha256(buf), bytes: buf.length };
  }
  const manifest = {
    schema_version: 1,
    software_id: SOFTWARE_ID,
    edition: EDITION,
    locale,
    name: parsed["app-lang.json"].name || parsed["ext-lang.json"].meta?.name || locale,
    app_keys: flattenKeys(parsed["app-lang.json"]).size,
    ext_keys: flattenKeys(parsed["ext-lang.json"]).size,
    files,
  };
  fs.writeFileSync(path.join(dir, "pack-manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  console.log(`BUILD ${locale}: app_keys=${manifest.app_keys} ext_keys=${manifest.ext_keys}`);
}

function verifyLocale(locale, baseApp, baseExt, knownNames, registered) {
  const dir = path.join(PACKS_DIR, locale);
  const errs = [];
  let appKeys = 0, extKeys = 0;
  if (!fs.existsSync(dir)) return { locale, appKeys, extKeys, errs: [`Folder not found: ${dir}`] };

  for (const name of ALL_FILES) if (!fs.existsSync(path.join(dir, name))) errs.push(`missing file: ${name}`);
  if (!registered.has(locale)) errs.push(`languages.js missing code: "${locale}"`);

  try {
    const m = readJson(path.join(dir, "pack-manifest.json"));
    if (m.schema_version !== 1) errs.push("manifest schema_version !== 1");
    if (m.software_id !== SOFTWARE_ID) errs.push(`manifest software_id !== "${SOFTWARE_ID}"`);
    if (m.edition !== EDITION) errs.push(`manifest edition !== "${EDITION}"`);
    if (m.locale !== locale) errs.push(`manifest locale !== "${locale}"`);
    for (const name of REQUIRED_FILES) {
      const full = path.join(dir, name);
      if (!fs.existsSync(full)) continue;
      const buf = readBuf(full);
      const entry = m.files?.[name];
      if (!entry) errs.push(`manifest missing ${name}`);
      else {
        if (entry.sha256 !== sha256(buf)) errs.push(`sha256 mismatch: ${name}`);
        if (entry.bytes !== buf.length) errs.push(`bytes mismatch: ${name}`);
      }
    }
  } catch (e) { errs.push(`pack-manifest.json: ${e.message}`); }

  try {
    const map = flattenKeys(readJson(path.join(dir, "app-lang.json")));
    appKeys = map.size;
    compareMaps("app-lang", baseApp, map, errs);
  } catch (e) { errs.push(`app-lang.json: ${e.message}`); }

  try {
    const ext = readJson(path.join(dir, "ext-lang.json"));
    const map = flattenKeys(ext);
    extKeys = map.size;
    compareMaps("ext-lang", baseExt, map, errs);
    const meta = ext.meta || {};
    if (typeof meta.continue_phrase !== "string" || !meta.continue_phrase.trim()) errs.push("ext meta.continue_phrase empty");
    if (typeof meta.default_slot1_name !== "string" || !meta.default_slot1_name.endsWith(".md")) errs.push("ext meta.default_slot1_name must end with .md");
    const list = Array.isArray(meta.known_default_slot1_names) ? meta.known_default_slot1_names : [];
    for (const req of [...knownNames, meta.default_slot1_name].filter(Boolean)) {
      if (!list.includes(req)) errs.push(`ext meta.known_default_slot1_names missing "${req}"`);
    }
  } catch (e) { errs.push(`ext-lang.json: ${e.message}`); }

  try {
    const desc = readJson(path.join(dir, "manifest-meta.json")).description;
    if (typeof desc !== "string" || !desc.trim()) errs.push("manifest-meta.json description empty");
    else if (desc.length > 132) errs.push(`manifest-meta.json description ${desc.length} > 132 chars`);
  } catch (e) { errs.push(`manifest-meta.json: ${e.message}`); }

  const mdPath = path.join(dir, "default-slot-1.md");
  if (fs.existsSync(mdPath)) {
    const md = readBuf(mdPath).toString("utf8");
    if (!md.trim()) errs.push("default-slot-1.md empty");
    for (const tok of MD_TOKENS) if (!md.includes(tok)) errs.push(`default-slot-1.md missing "${tok}"`);
  }
  return { locale, appKeys, extKeys, errs };
}

function main() {
  const [cmd, target] = process.argv.slice(2);
  if (!["build-manifest", "verify"].includes(cmd) || !target) {
    console.error("Usage: node app/scripts/packTool.mjs <build-manifest|verify> <locale|--all>");
    process.exit(1);
  }
  const locales = listLocales(target);
  if (cmd === "build-manifest") { locales.forEach(buildManifest); return; }

  const baseApp = flattenKeys(readJson(path.join(PACKS_DIR, BASE_LOCALE, "app-lang.json")));
  const baseExtJson = readJson(path.join(PACKS_DIR, BASE_LOCALE, "ext-lang.json"));
  const baseExt = flattenKeys(baseExtJson);
  const viExtPath = path.join(PACKS_DIR, "vi", "ext-lang.json");
  const knownNames = [baseExtJson.meta?.default_slot1_name, fs.existsSync(viExtPath) ? readJson(viExtPath).meta?.default_slot1_name : ""].filter(Boolean);
  const registered = loadRegisteredLocales();

  let totalErrs = 0;
  for (const loc of locales) {
    const res = verifyLocale(loc, baseApp, baseExt, knownNames, registered);
    totalErrs += res.errs.length;
    console.log(`${res.errs.length ? "FAIL" : "PASS"} ${loc} | app_keys=${res.appKeys} ext_keys=${res.extKeys} errors=${res.errs.length}`);
    for (const err of res.errs) console.log(`  - ${err}`);
  }
  if (totalErrs > 0) process.exit(1);
}

main();
