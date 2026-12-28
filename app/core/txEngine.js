import fs from "node:fs";
import path from "node:path";
import {
  APP_ROOT, inspectTarget, probeServerOnline, probeWriteAccess,
  sha256Buf, sha256File, validatePack,
} from "./preflight.js";

const RUNTIME_DIR = path.join(APP_ROOT, ".runtime");
const JOURNAL_PATH = path.join(RUNTIME_DIR, "tx-journal.json");
const RETRY_CODES = new Set(["EBUSY", "EPERM", "EACCES"]);

let txBusy = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const safeUnlink = (p) => { try { if (p && fs.existsSync(p)) fs.unlinkSync(p); } catch { /* ignore */ } };
const safeRmDir = (p) => { try { if (p && fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true }); } catch { /* ignore */ } };

function writeJournal(journal) {
  fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  fs.writeFileSync(JOURNAL_PATH, JSON.stringify(journal, null, 2) + "\n", "utf8");
}

export async function renameWithRetry(src, dest, tries = 3, delayMs = 300) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try { fs.renameSync(src, dest); return; }
    catch (err) {
      lastErr = err;
      if (!RETRY_CODES.has(err.code) || i === tries - 1) throw err;
      await sleep(delayMs);
    }
  }
  throw lastErr;
}

export function sweepOrphans(targetDirs = []) {
  const dirs = new Set([...targetDirs.filter(Boolean), RUNTIME_DIR]);
  const isOrphan = (n) => n.startsWith(".qli-probe-") || n.endsWith(".qli-stage.tmp") || n.endsWith(".qli-restore.tmp");
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    try {
      for (const entry of fs.readdirSync(dir)) {
        if (isOrphan(entry)) safeUnlink(path.join(dir, entry));
      }
    } catch { /* ignore unreadable dir */ }
  }
}

export function getPendingJournal() {
  if (!fs.existsSync(JOURNAL_PATH)) return null;
  try { return JSON.parse(fs.readFileSync(JOURNAL_PATH, "utf8")); }
  catch { return null; }
}

export async function rollbackFromJournal(journal) {
  if (!journal || !Array.isArray(journal.targets)) {
    return { ok: false, recovered: false, lockedFiles: [], canRetryRollback: true };
  }
  journal.state = "ROLLING_BACK";
  writeJournal(journal);
  const lockedFiles = [];
  let restoredCount = 0;
  for (const item of journal.targets) {
    try {
      if (item.existed === false) {
        if (fs.existsSync(item.dest)) fs.unlinkSync(item.dest);
        restoredCount++;
        continue;
      }
      if (!item.backupFile || !fs.existsSync(item.backupFile)) { lockedFiles.push(item.dest); continue; }
      const restoreTmp = `${item.dest}.qli-restore.tmp`;
      fs.writeFileSync(restoreTmp, fs.readFileSync(item.backupFile));
      await renameWithRetry(restoreTmp, item.dest);
      if (sha256File(item.dest) !== item.beforeSha) throw new Error(`Restore SHA mismatch for ${item.dest}`);
      restoredCount++;
    } catch {
      lockedFiles.push(item.dest);
    }
  }
  if (lockedFiles.length > 0) return { ok: false, recovered: false, lockedFiles, canRetryRollback: true };
  const targetDirs = journal.targets.map((t) => path.dirname(t.dest));
  safeRmDir(journal.backupDir);
  safeUnlink(JOURNAL_PATH);
  sweepOrphans(targetDirs);
  return { ok: true, recovered: true, restoredCount };
}

export async function recoverIfNeeded() {
  const journal = getPendingJournal();
  if (!journal || journal.state === "DONE") return { ok: true, needed: false };
  return rollbackFromJournal(journal);
}

function buildManifestBuffer(manifestPath, description) {
  const manifestObj = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  manifestObj.description = description;
  return Buffer.from(JSON.stringify(manifestObj, null, 2) + "\n", "utf8");
}

function syncInstalledOverride(dataDir, buffers) {
  const overrideDir = path.join(dataDir, "i18n-override");
  fs.mkdirSync(overrideDir, { recursive: true });
  const files = [
    ["app-lang.json", buffers.appLang],
    ["ext-lang.json", buffers.extLang],
    ["default-slot-1.md", buffers.defaultSlot1],
    ["manifest-meta.json", buffers.manifestMeta],
  ];
  for (const [name, buf] of files) {
    const dest = path.join(overrideDir, name);
    const tmp = `${dest}.qli-override.tmp`;
    try {
      fs.writeFileSync(tmp, buf);
      fs.renameSync(tmp, dest);
    } catch (err) {
      safeUnlink(tmp);
      throw err;
    }
  }
}

export async function applyLanguagePack({ softwareId, versionId, language, targetPath, simulateFailStep = null }) {
  if (txBusy) return { ok: false, status: 409, error: "Another language installation is already in progress." };
  txBusy = true;
  let journal = null, backupDone = false, targetDirs = [];
  try {
    const pending = getPendingJournal();
    if (pending && pending.state !== "DONE") {
      const rec = await recoverIfNeeded();
      if (!rec.recovered) {
        return { ok: false, error: "Pending rollback could not complete.", canRetryRollback: true, rollbackResult: rec };
      }
    }
    const pack = validatePack(softwareId, language, versionId);
    if (!pack.ok) return { ok: false, error: pack.error };
    const target = inspectTarget(targetPath, versionId);
    if (!target.ok) return { ok: false, error: target.error };
    const { paths } = target;
    targetDirs = [path.dirname(paths.appLang), path.dirname(paths.extLang), path.dirname(paths.manifest)];
    const writeProbe = probeWriteAccess(targetDirs);
    if (!writeProbe.ok) return { ok: false, error: writeProbe.error };

    const manifestBuf = buildManifestBuffer(paths.manifest, pack.metaObj.description);
    const items = [
      { key: "appLang", dest: paths.appLang, buf: pack.buffers.appLang, isJson: true },
      { key: "extLang", dest: paths.extLang, buf: pack.buffers.extLang, isJson: true },
      { key: "defaultSlot1", dest: paths.defaultSlot1, buf: pack.buffers.defaultSlot1, isJson: false },
      { key: "manifest", dest: paths.manifest, buf: manifestBuf, isJson: true },
    ];
    const txId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const backupDir = path.join(RUNTIME_DIR, `snapshot-${txId}`);
    fs.mkdirSync(backupDir, { recursive: true });
    journal = { txId, state: "BACKUP", backupDir, targets: [] };

    for (const item of items) {
      const existed = fs.existsSync(item.dest);
      const backupFile = existed ? path.join(backupDir, `${item.key}.bak`) : null;
      const beforeSha = existed ? sha256File(item.dest) : null;
      if (existed) fs.copyFileSync(item.dest, backupFile);
      journal.targets.push({
        key: item.key, dest: item.dest, backupFile, existed, beforeSha,
        expectedSha: sha256Buf(item.buf), stagePath: `${item.dest}.qli-stage.tmp`, isJson: item.isJson,
      });
    }
    writeJournal(journal);
    backupDone = true;

    for (let i = 0; i < items.length; i++) {
      const jt = journal.targets[i];
      fs.writeFileSync(jt.stagePath, items[i].buf);
      if (sha256File(jt.stagePath) !== jt.expectedSha) throw new Error(`Stage SHA mismatch for ${jt.key}`);
      if (jt.isJson) JSON.parse(fs.readFileSync(jt.stagePath, "utf8"));
    }
    journal.state = "STAGE";
    writeJournal(journal);

    journal.state = "COMMIT";
    writeJournal(journal);
    for (let idx = 0; idx < journal.targets.length; idx++) {
      if (simulateFailStep === "COMMIT_AFTER_2" && idx === 2) throw new Error("Simulated commit failure");
      await renameWithRetry(journal.targets[idx].stagePath, journal.targets[idx].dest);
    }

    journal.state = "VERIFY";
    writeJournal(journal);
    for (const jt of journal.targets) {
      if (sha256File(jt.dest) !== jt.expectedSha) throw new Error(`Verify SHA mismatch for ${jt.key}`);
      if (jt.isJson) JSON.parse(fs.readFileSync(jt.dest, "utf8"));
    }

    if (target.layout === "installed" && fs.existsSync(paths.dataDir)) syncInstalledOverride(paths.dataDir, pack.buffers);
    safeRmDir(backupDir);
    safeUnlink(JOURNAL_PATH);
    sweepOrphans(targetDirs);
    const serverOnline = await probeServerOnline(50101);
    return {
      ok: true, applied: true, locale: language, localeName: pack.manifest.name,
      targetPath: target.targetPath, layout: target.layout, serverOnline, filesUpdated: 4,
    };
  } catch (err) {
    let rb = null;
    if (backupDone && journal) rb = await rollbackFromJournal(journal);
    else { if (journal?.backupDir) safeRmDir(journal.backupDir); safeUnlink(JOURNAL_PATH); sweepOrphans(targetDirs); }
    return { ok: false, error: err.message, rolledBack: Boolean(rb?.recovered), rollbackResult: rb };
  } finally {
    txBusy = false;
  }
}
