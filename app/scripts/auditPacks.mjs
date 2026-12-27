import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACKS_DIR = path.resolve(APP_ROOT, "..", "packs", "antigravity-cli-control");
const REPORT_PATH = path.resolve(APP_ROOT, "..", "packs", ".audit-report.json");
const ALL_FILES = ["pack-manifest.json", "app-lang.json", "ext-lang.json", "default-slot-1.md", "manifest-meta.json"];
const META_KEYS = new Set(["schema_version", "locale", "name", "meta", "metadata"]);
const HTML_KEYS = new Set(["ui.tunnel_step1_desc_html", "ui.accounts_empty_html"]);
const RTL_LOCALES = new Set(["ar", "fa", "he"]);
const BIDI_RE = /[\u202A-\u202E\u2066-\u2069]/;
const ERR_TERMS = [
  "Vestormer", "50101", "4415", "4430", "A5G8K2M7X4", "TryCloudflare", "winget", "Node.js",
  "npm install", "node_modules", "config.json", "tunnel-config.yml", "cert.pem", "manifest.json",
  "server.js", "app\\data", "agy_plan", "agy_run", "agy_sessions_list", "agy_usage", "@Antigravity CLI Control",
];
const WARN_TERMS = ["Developer mode", "Load unpacked", "Authorize", "Spirit Wings", "Star Ring", "Drain Gate"];
const MD_TOKENS = ["agy_plan", "agy_run", "agy_sessions_list", "agy_usage", "@Antigravity CLI Control"];
const NARROW_RE = /^(ps\.(wiz_pill_|install_step_|uninstall_step_)|ext\.(hud_btn_|hud_on$|hud_off$|pop_pin_btn$|pop_clear_logs$|pop_open_tab$)|ui\.(acc_btn_|btn_stop$|copy_link$|cancel$|confirm$|close$))/;
const TECH_NOISE_RE = /\{[^{}]+\}|\b(?:Antigravity|CLI|Control|Cyberpunk|Vestormer|Cloudflare|TryCloudflare|Gemini|Google|Node\.js|winget|MCP|SSE|URL|JSON|HTML|agy|Ctrl|Enter|Shift|Alt|Tab|ESC|OK|F5|https?|com)\b/gi;

const hasBom = (b) => b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf;
const readJson = (f) => JSON.parse(fs.readFileSync(f).toString("utf8").replace(/^\uFEFF/, ""));
const isTechOnly = (s) => s.trim().length < 6 || !/[A-Za-z]{2,}/.test(s.replace(TECH_NOISE_RE, ""));
const add = (list, type, key, msg) => list.push({ type, key, msg });

function flatten(obj, prefix = "", out = new Map(), root = true) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (root && META_KEYS.has(k)) continue;
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out, false);
    else out.set(key, v);
  }
  return out;
}

function checkBraces(val) {
  const vars = [];
  let depth = 0, badSpace = false, inverted = false, cur = "";
  for (const ch of val) {
    if (ch === "{") {
      if (depth > 0) return { ok: false, reason: "nested {", vars };
      depth = 1; cur = "";
    } else if (ch === "}") {
      if (depth === 0) { inverted = true; continue; }
      if (!cur || /\s/.test(cur)) badSpace = true;
      vars.push(cur); depth = 0; cur = "";
    } else if (depth === 1) cur += ch;
  }
  if (depth !== 0) return { ok: false, reason: "unclosed {", vars };
  if (inverted) return { ok: false, reason: "stray/inverted }", vars };
  if (badSpace) return { ok: false, reason: "whitespace/empty in {}", vars };
  return { ok: true, vars: [...new Set(vars)].sort().join(",") };
}

function checkPs51(locales) {
  const dir = PACKS_DIR.replace(/'/g, "''");
  const ps = `$ErrorActionPreference='Stop';[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false);$u=[System.Text.UTF8Encoding]::new($false);$r=@{};$locs=[Console]::In.ReadToEnd()|ConvertFrom-Json;foreach($l in $locs){$p=Join-Path (Join-Path '${dir}' $l) 'app-lang.json';try{$j=[System.IO.File]::ReadAllText($p,$u)|ConvertFrom-Json;$ok=($null -ne $j.ps -and @($j.ps.PSObject.Properties).Count -gt 0);$r[$l]=if($ok){'ok'}else{'empty_ps'}}catch{$r[$l]="err:$($_.Exception.Message)"}};$r|ConvertTo-Json -Compress`;
  const out = execFileSync("powershell.exe", ["-NoProfile", "-Command", ps], {
    input: JSON.stringify(locales), encoding: "utf8", maxBuffer: 4 * 1024 * 1024,
  });
  return JSON.parse(out.trim());
}

function auditLocale(loc, base, viSlot1, ps51Status) {
  const dir = path.join(PACKS_DIR, loc);
  const errors = [], warnings = [], identical = [];
  for (const name of ALL_FILES) {
    const f = path.join(dir, name);
    if (!fs.existsSync(f)) { add(errors, "missing_file", name, `Missing ${name}`); continue; }
    if (hasBom(fs.readFileSync(f))) add(errors, "bom", name, `UTF-8 BOM in ${name}`);
  }
  if (ps51Status !== "ok") add(errors, "ps51", "app-lang.json", `PS 5.1: ${ps51Status}`);

  let appJson, extJson, metaJson, mdText = "";
  try { appJson = readJson(path.join(dir, "app-lang.json")); } catch (e) { add(errors, "json", "app-lang.json", e.message); }
  try { extJson = readJson(path.join(dir, "ext-lang.json")); } catch (e) { add(errors, "json", "ext-lang.json", e.message); }
  try { metaJson = readJson(path.join(dir, "manifest-meta.json")); } catch (e) { add(errors, "json", "manifest-meta.json", e.message); }

  const mdPath = path.join(dir, "default-slot-1.md");
  if (fs.existsSync(mdPath)) {
    const buf = fs.readFileSync(mdPath);
    mdText = buf.toString("utf8");
    if (buf.length < 5000) add(errors, "md", "default-slot-1.md", `Size ${buf.length} < 5000`);
    for (const t of MD_TOKENS) if (!mdText.includes(t)) add(errors, "md", "default-slot-1.md", `Missing ${t}`);
    if (!/180[–-]220/.test(mdText) || !/30[–-]90\s*s?/i.test(mdText) || !/(?<!\d)60(?!\d)/.test(mdText)) {
      add(errors, "md", "default-slot-1.md", "Missing threshold (180–220 / 30–90s / 60)");
    }
    const apRe = loc === "vi" ? /Tiến độ tự động:/ : /Auto-Progress:/;
    const apWords = loc === "vi" ? ["Tiếp tục", "Chờ lệnh", "Hoàn thành"] : ["Continue", "Awaiting command", "Completed"];
    if (!apRe.test(mdText)) add(errors, "md", "default-slot-1.md", "Missing Auto-Progress label");
    for (const w of apWords) if (!mdText.includes(w)) add(errors, "md", "default-slot-1.md", `Missing "${w}"`);
  }

  if (metaJson) {
    const d = metaJson.description;
    if (typeof d !== "string" || d.length < 1 || d.length > 132) {
      add(errors, "manifest_meta", "description", `Bad length: ${typeof d === "string" ? d.length : "non-string"}`);
    }
  }
  if (extJson) {
    const m = extJson.meta || {};
    const expPhrase = loc === "vi" ? "Tiếp tục" : "Continue";
    const expSlot1 = loc === "vi" ? viSlot1 : base.slot1;
    if (m.continue_phrase !== expPhrase) add(errors, "ext_meta", "meta.continue_phrase", `"${m.continue_phrase}" !== "${expPhrase}"`);
    if (m.default_slot1_name !== expSlot1) add(errors, "ext_meta", "meta.default_slot1_name", `"${m.default_slot1_name}" !== "${expSlot1}"`);
  }

  const checkMap = (label, baseMap, targetJson) => {
    if (!targetJson) return;
    const map = flatten(targetJson);
    for (const [k, enVal] of baseMap.entries()) {
      if (!map.has(k)) { add(errors, "missing_key", k, `Missing in ${label}`); continue; }
      const val = map.get(k);
      if (typeof val !== "string" || !val.trim()) { add(errors, "empty_key", k, `Empty in ${label}`); continue; }
      const bEn = checkBraces(enVal), bVal = checkBraces(val);
      if (!bVal.ok) add(errors, "braces", k, bVal.reason);
      else if (bEn.vars !== bVal.vars) add(errors, "vars", k, `{${bEn.vars}} !== {${bVal.vars}}`);
      if (HTML_KEYS.has(k)) {
        const tags = val.match(/<\/?[^>]+>/g) || [];
        if (tags.join(",") !== "<strong>,</strong>" || /[<>]/.test(val.replace(/<\/?strong>/g, ""))) {
          add(errors, "html", k, `Broken HTML: [${tags.join(", ")}]`);
        }
      }
      if (k.startsWith("ps.") && /[\r\n]/.test(val)) add(errors, "ps_newline", k, "Contains CR/LF");
      if (k === "ps.common_agree_install" && !val.includes("&&")) add(warnings, "ps_mnemonic", k, "Missing && mnemonic");
      for (const t of ERR_TERMS) if (enVal.includes(t) && !val.includes(t)) add(errors, "forbidden_term", k, `Missing "${t}"`);
      for (const t of WARN_TERMS) if (enVal.includes(t) && !val.includes(t)) add(warnings, "term_warn", k, `Missing "${t}"`);
      if (loc !== "en-GB" && loc !== "en-US" && val === enVal && !isTechOnly(val)) identical.push(k);
      if (NARROW_RE.test(k) && val.length > Math.max(enVal.length * 1.7, enVal.length + 8)) {
        add(warnings, "overflow", k, `len ${val.length} > max(${Math.round(enVal.length * 1.7)}, ${enVal.length + 8}) [en=${enVal.length}]`);
      }
      if (RTL_LOCALES.has(loc)) {
        if (BIDI_RE.test(val)) add(errors, "rtl_bidi", k, "Bidi override char");
        if (/\}[^{}\s]+\{/.test(val) && !/\}[^{}\s]+\{/.test(enVal)) add(errors, "rtl_var", k, "Inverted {var} braces");
      }
    }
    for (const k of map.keys()) if (!baseMap.has(k)) add(errors, "extra_key", k, `Extra in ${label}`);
  };
  checkMap("app-lang.json", base.app, appJson);
  checkMap("ext-lang.json", base.ext, extJson);

  if (RTL_LOCALES.has(loc)) {
    if (BIDI_RE.test(mdText)) add(errors, "rtl_bidi", "default-slot-1.md", "Bidi override char");
    if (metaJson?.description && BIDI_RE.test(metaJson.description)) add(errors, "rtl_bidi", "manifest-meta.json", "Bidi override char");
  }
  if (identical.length >= 5) add(warnings, "untranslated", "keys", `${identical.length} keys identical to en-GB`);
  return { locale: loc, ps51: ps51Status, errors, warnings, untranslated_count: identical.length, untranslated_keys: identical };
}

function main() {
  const strict = process.argv.includes("--strict");
  const locales = fs.readdirSync(PACKS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  const baseExtJson = readJson(path.join(PACKS_DIR, "en-GB", "ext-lang.json"));
  const viExtJson = readJson(path.join(PACKS_DIR, "vi", "ext-lang.json"));
  const base = { app: flatten(readJson(path.join(PACKS_DIR, "en-GB", "app-lang.json"))), ext: flatten(baseExtJson), slot1: baseExtJson.meta.default_slot1_name };
  const ps51 = checkPs51(locales);
  const results = locales.map((loc) => auditLocale(loc, base, viExtJson.meta.default_slot1_name, ps51[loc] || "missing"));

  const errByType = {}, warnByType = {};
  let totalErrors = 0, totalWarnings = 0;
  for (const r of results) {
    totalErrors += r.errors.length; totalWarnings += r.warnings.length;
    for (const e of r.errors) errByType[e.type] = (errByType[e.type] || 0) + 1;
    for (const w of r.warnings) warnByType[w.type] = (warnByType[w.type] || 0) + 1;
  }
  const ps51Ok = results.filter((r) => r.ps51 === "ok").length;
  const report = { generated_at: new Date().toISOString(), locales_total: locales.length, ps51_ok: ps51Ok, total_errors: totalErrors, total_warnings: totalWarnings, errors_by_type: errByType, warnings_by_type: warnByType, results };
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), "utf8");

  console.log(`AUDIT ${locales.length} locales | ps51_ok=${ps51Ok}/${locales.length} | errors=${totalErrors} | warnings=${totalWarnings}`);
  console.log(`ERR_TYPES: ${JSON.stringify(errByType)} | WARN_TYPES: ${JSON.stringify(warnByType)}`);
  for (const r of [...results].filter((x) => x.errors.length || x.warnings.length).sort((a, b) => (b.errors.length * 100 + b.warnings.length) - (a.errors.length * 100 + a.warnings.length)).slice(0, 15)) {
    const top = [...r.errors, ...r.warnings].slice(0, 3).map((x) => `${x.type}:${x.key}`).join(", ");
    console.log(`- ${r.locale}: err=${r.errors.length} warn=${r.warnings.length} same=${r.untranslated_count} [${top}]`);
  }
  if (strict && totalErrors > 0) process.exit(1);
}

main();
