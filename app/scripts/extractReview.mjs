import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PACKS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "packs", "antigravity-cli-control");

const KEY_PATTERNS = [
  ["ps", /^(tray_|common_missing_|common_agree_install$|wiz_form_title$|wiz_s1_title$|wiz_s2_l2$|wiz_s4_title$|wiz_diag_|install_title$|install_note_cyb$|install_step_|install_done_status$|uninstall_title$|uninstall_chk_data$|uninstall_step_)/],
  ["ui", /^(auto_link_title$|auto_link_hint$|tunnel_step1_desc_html$|drain_active$|drain_step_|accounts_empty_html$|acc_confirm_del_msg$|acc_confirm_rotate_msg$|cli_sessions_sub$|auto_clean_tooltip$|shutdown_confirm_msg$|copy_link$|acc_btn_rename$|acc_btn_disable$)/],
  ["cyber", /^(preset_|gfx_.*_title$|gfx_tour_banner$|running_low_warn$|waiting_energy$|signal_lost_not_signed_in$|crystal_)/],
  ["ext", /^(pop_auto_allow_|pop_danger_title$|pop_auto_cont_|pop_manual_title$|pop_wf_|hud_btn_|hud_disconnected_tip$|md_empty_slot_title$)/],
];

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const readMdHead = (p) =>
  fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim()).slice(0, 3);

function loadLocale(loc) {
  const dir = path.join(PACKS_DIR, loc);
  if (!fs.existsSync(dir)) throw new Error(`Locale not found: ${loc}`);
  const app = readJson(path.join(dir, "app-lang.json"));
  const ext = readJson(path.join(dir, "ext-lang.json"));
  const meta = readJson(path.join(dir, "manifest-meta.json"));
  const md = readMdHead(path.join(dir, "default-slot-1.md"));
  const sections = { ps: app.ps || {}, ui: app.ui || {}, cyber: app.cyber || {}, ext: ext.ext || {} };
  return { sections, meta, md };
}

function parseArgs(argv) {
  const locales = [];
  let out = "";
  let asJson = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out" && argv[i + 1]) out = argv[++i];
    else if (a === "--json") asJson = true;
    else if (!a.startsWith("-")) locales.push(a);
  }
  return { locales, out, asJson };
}

function main() {
  const { locales, out, asJson } = parseArgs(process.argv.slice(2));
  if (!locales.length) {
    console.error("Usage: node app/scripts/extractReview.mjs <locale1> [locale2 ...] [--json] [--out <file>]");
    process.exit(1);
  }
  const vi = loadLocale("vi");
  const en = loadLocale("en-GB");
  const keys = [];
  for (const [sec, re] of KEY_PATTERNS) {
    for (const k of Object.keys(en.sections[sec]).sort()) {
      if (re.test(k)) keys.push([sec, k]);
    }
  }
  const rows = [];
  for (const loc of locales) {
    const t = loc === "en-GB" ? en : loc === "vi" ? vi : loadLocale(loc);
    rows.push({
      locale: loc,
      manifest_meta: { vi: vi.meta.description, en: en.meta.description, val: t.meta.description },
      md_head: { vi: vi.md, en: en.md, val: t.md },
      keys: keys.map(([sec, k]) => ({
        key: `${sec}.${k}`,
        vi: vi.sections[sec][k] ?? "",
        en: en.sections[sec][k] ?? "",
        val: t.sections[sec][k] ?? "",
      })),
    });
  }
  const content = asJson
    ? JSON.stringify({ key_count: keys.length, locales: rows }, null, 2)
    : rows.map((r) => [
        `=== ${r.locale} (${keys.length} keys) ===`,
        `meta.desc | ${r.manifest_meta.vi} | ${r.manifest_meta.en} | ${r.manifest_meta.val}`,
        ...[0, 1, 2].map((i) => `md.${i + 1} | ${r.md_head.vi[i] ?? ""} | ${r.md_head.en[i] ?? ""} | ${r.md_head.val[i] ?? ""}`),
        ...r.keys.map((x) => `${x.key} | ${x.vi} | ${x.en} | ${x.val}`),
      ].join("\n")).join("\n\n");

  if (out) fs.writeFileSync(out, content + "\n", "utf8");
  else console.log(content);
}

main();
