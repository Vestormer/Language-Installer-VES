import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { execFile, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PACKS_ROOT = path.resolve(APP_ROOT, "..", "packs");
export const LOOPBACK = "127.0.0.1";

const PACK_FILES = [
  ["appLang", "app-lang.json", true],
  ["extLang", "ext-lang.json", true],
  ["defaultSlot1", "default-slot-1.md", false],
  ["manifestMeta", "manifest-meta.json", true],
];

export const sha256Buf = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
export const sha256File = (filePath) => sha256Buf(fs.readFileSync(filePath));

function isSystemPath(resolved) {
  const norm = path.normalize(resolved).replace(/[\\/]+$/, "").toLowerCase();
  const sysRoots = [
    "c:\\windows", "c:\\program files", "c:\\program files (x86)", "c:\\windows\\system32",
    process.env.SystemRoot, process.env.ProgramFiles, process.env["ProgramFiles(x86)"],
  ].filter(Boolean).map((p) => path.normalize(p).replace(/[\\/]+$/, "").toLowerCase());
  return sysRoots.some((dir) => norm === dir || norm.startsWith(`${dir}\\`));
}

export function isForbiddenPath(targetPath) {
  if (typeof targetPath !== "string") return true;
  const raw = targetPath.trim();
  if (!raw || raw.split(/[\\/]/).includes("..")) return true;
  const resolved = path.resolve(raw);
  const parsedRoot = path.parse(resolved).root.toLowerCase();
  if (parsedRoot === resolved.toLowerCase() || isSystemPath(resolved)) return true;
  try {
    if (fs.lstatSync(resolved).isSymbolicLink()) {
      const real = fs.realpathSync(resolved);
      const realRoot = path.parse(real).root.toLowerCase();
      if (isSystemPath(real) || realRoot === real.toLowerCase() || realRoot !== parsedRoot) return true;
    }
  } catch (err) {
    if (err.code !== "ENOENT") return true;
  }
  return false;
}

export function detectRegistryInstall() {
  try {
    const out = execFileSync("reg.exe", ["query", "HKCU\\Software\\AntigravityCLIControl"], {
      encoding: "utf8", timeout: 3000,
    });
    const pathMatch = out.match(/^\s*InstallPath\s+REG_\w+\s+(.+?)\s*$/im);
    const edMatch = out.match(/^\s*Edition\s+REG_\w+\s+(.+?)\s*$/im);
    if (!pathMatch) return null;
    return { installPath: pathMatch[1].trim(), edition: edMatch ? edMatch[1].trim().toLowerCase() : "cyberpunk" };
  } catch {
    return null;
  }
}

export function pickFolderDialog(initialDir = "") {
  const psScript = [
    "[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)",
    "Add-Type -AssemblyName System.Windows.Forms",
    "Add-Type -AssemblyName System.Drawing",
    "[System.Windows.Forms.Application]::EnableVisualStyles()",
    "$o = New-Object System.Windows.Forms.Form",
    "$o.TopMost = $true; $o.ShowInTaskbar = $false; $o.FormBorderStyle = 'None'",
    "$o.StartPosition = 'Manual'; $o.Location = New-Object System.Drawing.Point(-32000,-32000); $o.Size = New-Object System.Drawing.Size(1,1)",
    "$d = New-Object System.Windows.Forms.FolderBrowserDialog",
    "$d.ShowNewFolderButton = $false",
    "if ($env:QLI_INIT_DIR -and (Test-Path -LiteralPath $env:QLI_INIT_DIR)) { $d.SelectedPath = $env:QLI_INIT_DIR }",
    "try { $o.Show(); $o.Activate(); if ($d.ShowDialog($o) -eq [System.Windows.Forms.DialogResult]::OK -and $d.SelectedPath) { [Console]::Write($d.SelectedPath) } } finally { $o.Dispose(); $d.Dispose() }",
  ].join("; ");
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-STA", "-Command", psScript],
      { env: { ...process.env, QLI_INIT_DIR: initialDir || "" }, encoding: "utf8", windowsHide: true, timeout: 120000 },
      (err, stdout) => {
        const picked = (stdout || "").trim();
        resolve(err || !picked ? { ok: false, canceled: true } : { ok: true, path: picked });
      },
    );
  });
}

export function probeServerOnline(port = 50101) {
  return new Promise((resolve) => {
    const req = http.request({ hostname: LOOPBACK, port, path: "/api/ping", method: "GET", timeout: 700 }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on("timeout", () => { req.destroy(); resolve(false); });
    req.on("error", () => resolve(false));
    req.end();
  });
}

export function listAvailablePacks(softwareId) {
  const baseDir = path.join(PACKS_ROOT, String(softwareId || ""));
  if (!softwareId || !fs.existsSync(baseDir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    try {
      const m = JSON.parse(fs.readFileSync(path.join(baseDir, entry.name, "pack-manifest.json"), "utf8"));
      if (m.schema_version !== 1 || !m.locale || !m.name || !m.files) continue;
      results.push({ locale: m.locale, name: m.name, edition: m.edition || "", appKeys: Number(m.app_keys) || 0, extKeys: Number(m.ext_keys) || 0 });
    } catch { /* skip invalid pack */ }
  }
  return results;
}

export function validatePack(softwareId, locale, expectedEdition = "cyberpunk") {
  const packDir = path.join(PACKS_ROOT, String(softwareId || ""), String(locale || ""));
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(packDir, "pack-manifest.json"), "utf8"));
  } catch (err) {
    return { ok: false, error: `Cannot read pack-manifest.json: ${err.message}` };
  }
  if (manifest.schema_version !== 1) return { ok: false, error: "Unsupported pack schema_version." };
  if (manifest.edition !== expectedEdition) return { ok: false, error: `Edition mismatch: expected ${expectedEdition}, got ${manifest.edition}.` };
  const buffers = {};
  let metaObj = null;
  for (const [key, fileName, isJson] of PACK_FILES) {
    const info = manifest.files?.[fileName];
    if (!info?.sha256 || typeof info.bytes !== "number") return { ok: false, error: `Missing manifest entry for ${fileName}.` };
    let buf;
    try { buf = fs.readFileSync(path.join(packDir, fileName)); }
    catch (err) { return { ok: false, error: `Missing pack file ${fileName}: ${err.message}` }; }
    if (buf.length !== info.bytes) return { ok: false, error: `Byte size mismatch for ${fileName}.` };
    if (sha256Buf(buf) !== info.sha256) return { ok: false, error: `SHA-256 mismatch for ${fileName}.` };
    if (isJson) {
      let parsed;
      try { parsed = JSON.parse(buf.toString("utf8")); }
      catch (err) { return { ok: false, error: `Invalid JSON in ${fileName}: ${err.message}` }; }
      if (fileName === "manifest-meta.json") {
        if (typeof parsed?.description !== "string" || !parsed.description.trim()) {
          return { ok: false, error: "manifest-meta.json must contain a non-empty description string." };
        }
        metaObj = parsed;
      }
    }
    buffers[key] = buf;
  }
  return { ok: true, manifest, buffers, metaObj };
}

export function inspectTarget(targetPath, edition = "cyberpunk") {
  if (isForbiddenPath(targetPath)) return { ok: false, error: "Target path is forbidden or unsafe." };
  const resolved = path.resolve(targetPath.trim());
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isDirectory()) return { ok: false, error: "Target directory does not exist." };
  const appPkgPath = path.join(resolved, "app", "package.json");
  const required = [
    appPkgPath, path.join(resolved, "app", "server.js"), path.join(resolved, "app", "core", "apiRouter.js"),
    path.join(resolved, "app", "i18n", "t.js"), path.join(resolved, "app", "i18n", "lang.json"),
  ];
  if (edition === "cyberpunk") required.push(path.join(resolved, "app", "public", "features", "cyberpunk", "gfxSettings.js"));
  for (const fp of required) {
    if (!fs.existsSync(fp)) return { ok: false, error: `Missing required file: ${path.relative(resolved, fp)}` };
  }
  try {
    if (JSON.parse(fs.readFileSync(appPkgPath, "utf8")).name !== "antigravity-cli-control") {
      return { ok: false, error: "Target app/package.json name mismatch." };
    }
  } catch (err) {
    return { ok: false, error: `Invalid app/package.json: ${err.message}` };
  }
  const instManifest = path.join(resolved, "extension", "extension", "manifest.json");
  const repoManifest = path.join(resolved, "extension", "manifest.json");
  const layout = fs.existsSync(instManifest) ? "installed" : fs.existsSync(repoManifest) ? "repo" : null;
  if (!layout) return { ok: false, error: "Extension manifest.json not found." };
  const manifestPath = layout === "installed" ? instManifest : repoManifest;
  const extDir = path.dirname(manifestPath);
  if (!fs.existsSync(path.join(extDir, "i18n.js"))) return { ok: false, error: "Missing extension i18n.js." };
  try {
    if (JSON.parse(fs.readFileSync(manifestPath, "utf8")).manifest_version !== 3) {
      return { ok: false, error: "Extension manifest_version must be 3." };
    }
  } catch (err) {
    return { ok: false, error: `Invalid extension manifest.json: ${err.message}` };
  }
  const appLangPath = path.join(resolved, "app", "i18n", "lang.json");
  let currentLocale = "", currentLocaleName = "";
  try {
    const cur = JSON.parse(fs.readFileSync(appLangPath, "utf8"));
    currentLocale = cur.meta?.locale || cur.locale || "";
    currentLocaleName = cur.meta?.name || cur.name || "";
  } catch { /* unreadable locale */ }
  return {
    ok: true, targetPath: resolved, layout, edition, currentLocale, currentLocaleName,
    paths: {
      appLang: appLangPath, extLang: path.join(extDir, "i18n", "lang.json"),
      defaultSlot1: path.join(extDir, "default-slot-1.md"), manifest: manifestPath,
      dataDir: path.join(resolved, "app", "data"),
    },
  };
}

export function probeWriteAccess(dirs) {
  for (const dir of dirs) {
    const probePath = path.join(dir, `.qli-probe-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.tmp`);
    try { fs.writeFileSync(probePath, Buffer.from([0x20])); }
    catch (err) { return { ok: false, error: `No write access to ${dir}: ${err.message}` }; }
    finally {
      try { if (fs.existsSync(probePath)) fs.unlinkSync(probePath); } catch { /* ignore */ }
    }
  }
  return { ok: true };
}
