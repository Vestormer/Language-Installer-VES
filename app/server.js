import http from "node:http";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { detectRegistryInstall, inspectTarget, listAvailablePacks, pickFolderDialog } from "./core/preflight.js";
import { applyLanguagePack, getPendingJournal, recoverIfNeeded, sweepOrphans } from "./core/txEngine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_INSTANCE_ID = crypto.createHash("sha256").update(path.resolve(__dirname, "..").toLowerCase()).digest("hex").slice(0, 12);
const PUBLIC_DIR = path.resolve(__dirname, "public");
const HOST = "127.0.0.1";
const MAX_BODY_BYTES = 16384;
const PIPE_NAME = `\\\\.\\pipe\\language-installer-${APP_INSTANCE_ID}`;
const PROFILE_DIR_NAME = `language-installer-profile-${APP_INSTANCE_ID}`;
const FOCUS_DEBOUNCE_OPEN_MS = 4000;
const PIPE_CONNECT_TIMEOUT_MS = 1500;
const PIPE_RETRY_DELAY_MS = 300;

const args = new Set(process.argv.slice(2));
const NO_OPEN = args.has("--no-open");
const NO_IDLE = args.has("--no-idle");

const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8", ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webp": "image/webp", ".woff2": "font/woff2",
};

const clients = new Set();
let idleTimer = null;
let shutdownTimer = null;
let closing = false;
let lockServer = null;
let currentUrl = "";
let lastBrowserOpenAt = 0;
let focusing = false;

const keepaliveTimer = setInterval(() => {
  for (const res of clients) res.write(": keepalive\n\n");
}, 15000);
keepaliveTimer.unref();

function clearTimers() {
  if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
  if (shutdownTimer) { clearTimeout(shutdownTimer); shutdownTimer = null; }
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.destroy();
        return reject(Object.assign(new Error("Payload too large"), { status: 413 }));
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); }
      catch { reject(Object.assign(new Error("Invalid JSON"), { status: 400 })); }
    });
    req.on("error", reject);
  });
}

function shutdown() {
  if (closing) return;
  closing = true;
  clearTimers();
  clearInterval(keepaliveTimer);
  for (const res of clients) { try { res.end(); } catch {} }
  clients.clear();
  if (lockServer) {
    try { lockServer.close(); } catch {}
    lockServer = null;
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 500).unref();
}

function scheduleShutdown(delayMs) {
  if (shutdownTimer) clearTimeout(shutdownTimer);
  shutdownTimer = setTimeout(() => {
    shutdownTimer = null;
    if (clients.size === 0) shutdown();
  }, delayMs);
}

function openBrowser(url) {
  lastBrowserOpenAt = Date.now();
  const local = process.env.LOCALAPPDATA || "";
  const bin = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    local && path.join(local, "Microsoft\\Edge\\Application\\msedge.exe"),
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    local && path.join(local, "Google\\Chrome\\Application\\chrome.exe"),
  ].find((p) => p && fs.existsSync(p));
  if (bin) {
    spawn(bin, [
      `--app=${url}`, "--window-size=1060,747", "--disable-extensions",
      "--no-first-run", "--no-default-browser-check",
      `--user-data-dir=${path.join(os.tmpdir(), PROFILE_DIR_NAME)}`,
    ], { detached: true, stdio: "ignore" }).unref();
  } else {
    spawn("cmd", ["/c", "start", "", url], { detached: true, stdio: "ignore" }).unref();
  }
}

const FOCUS_PS_ENCODED = Buffer.from(`
$pids = @(Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -like '*${PROFILE_DIR_NAME}*' } |
  Select-Object -ExpandProperty ProcessId)
if ($pids.Count -eq 0) { exit 0 }

Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public static class WinFocus {
  private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll")]
  private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

  [DllImport("user32.dll")]
  private static extern bool IsWindowVisible(IntPtr hWnd);

  [DllImport("user32.dll")]
  private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

  [DllImport("user32.dll")]
  private static extern bool IsIconic(IntPtr hWnd);

  [DllImport("user32.dll")]
  private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

  [DllImport("user32.dll")]
  private static extern IntPtr GetForegroundWindow();

  [DllImport("user32.dll")]
  private static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);

  [DllImport("user32.dll")]
  private static extern bool BringWindowToTop(IntPtr hWnd);

  [DllImport("user32.dll")]
  private static extern bool SetForegroundWindow(IntPtr hWnd);

  [DllImport("kernel32.dll")]
  private static extern uint GetCurrentThreadId();

  public static void FocusFirstByPids(int[] pids) {
    var targetPids = new HashSet<uint>();
    foreach (var p in pids) {
      if (p > 0) targetPids.Add((uint)p);
    }
    if (targetPids.Count == 0) return;

    IntPtr found = IntPtr.Zero;
    EnumWindows((hwnd, lParam) => {
      if (!IsWindowVisible(hwnd)) return true;
      uint pid;
      GetWindowThreadProcessId(hwnd, out pid);
      if (targetPids.Contains(pid)) {
        found = hwnd;
        return false;
      }
      return true;
    }, IntPtr.Zero);

    if (found == IntPtr.Zero) return;

    if (IsIconic(found)) {
      ShowWindow(found, 9);
    }

    IntPtr fg = GetForegroundWindow();
    uint unused;
    uint fgThread = fg != IntPtr.Zero ? GetWindowThreadProcessId(fg, out unused) : 0;
    uint targetThread = GetWindowThreadProcessId(found, out unused);
    uint curThread = GetCurrentThreadId();
    bool attachedFg = false;
    bool attachedTarget = false;

    try {
      if (fgThread != 0 && fgThread != curThread) {
        attachedFg = AttachThreadInput(curThread, fgThread, true);
      }
      if (targetThread != 0 && targetThread != curThread) {
        attachedTarget = AttachThreadInput(curThread, targetThread, true);
      }
      BringWindowToTop(found);
      SetForegroundWindow(found);
    } finally {
      if (attachedTarget) AttachThreadInput(curThread, targetThread, false);
      if (attachedFg) AttachThreadInput(curThread, fgThread, false);
    }
  }
}
"@ -ErrorAction SilentlyContinue

[WinFocus]::FocusFirstByPids([int[]]$pids)
`, "utf16le").toString("base64");

function focusExistingWindow() {
  if (focusing || closing) return;
  focusing = true;
  let cleared = false;
  const done = () => {
    if (cleared) return;
    cleared = true;
    focusing = false;
  };
  const fallbackTimer = setTimeout(done, 5000);
  fallbackTimer.unref();
  try {
    const child = spawn("powershell.exe", [
      "-NoProfile",
      "-NonInteractive",
      "-WindowStyle", "Hidden",
      "-EncodedCommand", FOCUS_PS_ENCODED,
    ], { stdio: "ignore", windowsHide: true });
    child.on("error", () => {
      clearTimeout(fallbackTimer);
      done();
    });
    child.on("close", () => {
      clearTimeout(fallbackTimer);
      done();
    });
    child.unref();
  } catch {
    clearTimeout(fallbackTimer);
    done();
  }
}

function handleFocusRequest() {
  if (closing) return;
  if (clients.size > 0) {
    focusExistingWindow();
    return;
  }
  if (Date.now() - lastBrowserOpenAt < FOCUS_DEBOUNCE_OPEN_MS) return;
  clearTimers();
  if (!NO_OPEN && currentUrl) {
    openBrowser(currentUrl);
  }
}

function serveStatic(res, rawPath) {
  let decoded;
  try { decoded = decodeURIComponent(rawPath); }
  catch { res.writeHead(400); return res.end("Bad Request"); }

  const norm = decoded.replace(/\\/g, "/");
  if (norm.split("/").includes("..")) { res.writeHead(403); return res.end("Forbidden"); }

  const rel = norm === "/" ? "index.html" : norm.replace(/^\/+/, "");
  const resolved = path.resolve(PUBLIC_DIR, rel);
  if (resolved !== PUBLIC_DIR && !resolved.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403); return res.end("Forbidden");
  }

  const filePath = fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()
    ? path.join(resolved, "index.html")
    : resolved;

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(err.code === "ENOENT" ? 404 : 500);
      return res.end(err.code === "ENOENT" ? "Not Found" : "Internal Server Error");
    }
    const ext = path.extname(filePath).toLowerCase();
    const cache = norm.startsWith("/assets/")
      ? "public, max-age=3600"
      : ([".html", ".js", ".mjs", ".css"].includes(ext) ? "no-store" : "public, max-age=300");
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": cache,
      "Content-Length": data.length,
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || "/", "http://localhost");
  const rawPath = urlObj.pathname;

  if (req.method === "GET" && rawPath === "/api/ping") {
    return sendJson(res, 200, { ok: true, app: "Language Installer", mode: "live", version: "1.0.0" });
  }
  if (req.method === "GET" && rawPath === "/api/events") {
    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", Connection: "keep-alive" });
    res.write('event: ready\ndata: {"ok":true}\n\n');
    clearTimers();
    clients.add(res);
    req.on("close", () => {
      clients.delete(res);
      if (clients.size === 0) scheduleShutdown(2500);
    });
    return;
  }
  if (req.method === "POST" && rawPath === "/api/close") {
    res.writeHead(204);
    res.end();
    scheduleShutdown(1200);
    return;
  }
  if (req.method === "GET" && rawPath === "/api/packs") {
    const softwareId = urlObj.searchParams.get("softwareId") || "antigravity-cli-control";
    return sendJson(res, 200, { ok: true, softwareId, packs: listAvailablePacks(softwareId) });
  }
  if (req.method === "GET" && rawPath === "/api/detect") {
    const edition = urlObj.searchParams.get("edition") || "cyberpunk";
    const customPath = urlObj.searchParams.get("targetPath") || "";
    const registry = customPath ? null : detectRegistryInstall();
    const candidatePath = customPath || registry?.installPath || "";
    const inspection = candidatePath ? inspectTarget(candidatePath, edition) : null;
    return sendJson(res, 200, {
      ok: true, registry, targetPath: candidatePath, inspection, pendingRecovery: Boolean(getPendingJournal()),
    });
  }
  if (req.method === "POST" && rawPath === "/api/browse-target") {
    try {
      const body = await readJsonBody(req);
      const picked = await pickFolderDialog(body.initialDir || "");
      if (picked.ok && picked.path) {
        const inspection = inspectTarget(picked.path, body.edition || "cyberpunk");
        return sendJson(res, 200, { ok: true, canceled: false, path: picked.path, inspection });
      }
      return sendJson(res, 200, { ok: true, canceled: true });
    } catch (err) {
      return sendJson(res, err.status || 400, { ok: false, error: err.message });
    }
  }
  if (req.method === "POST" && rawPath === "/api/apply") {
    try {
      const { softwareId, versionId, language, targetPath } = await readJsonBody(req);
      const result = await applyLanguagePack({ softwareId, versionId, language, targetPath });
      return sendJson(res, result.ok ? 200 : (result.status || 400), result);
    } catch (err) {
      return sendJson(res, err.status || 400, { ok: false, error: err.message });
    }
  }
  if (req.method === "POST" && rawPath === "/api/retry-rollback") {
    try {
      const r = await recoverIfNeeded();
      return sendJson(res, r.ok ? 200 : 500, r);
    } catch (err) {
      return sendJson(res, err.status || 500, { ok: false, error: err.message });
    }
  }
  if (req.method === "GET" || req.method === "HEAD") return serveStatic(res, rawPath);
  res.writeHead(405);
  res.end("Method Not Allowed");
});

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

function startHttpServer() {
  server.listen(0, HOST, () => {
    recoverIfNeeded().catch(() => {});
    sweepOrphans();
    currentUrl = `http://${HOST}:${server.address().port}`;
    console.log(`READY ${currentUrl}`);
    if (!NO_OPEN) openBrowser(currentUrl);
    if (!NO_IDLE) idleTimer = setTimeout(() => { if (clients.size === 0) shutdown(); }, 25000);
  });
}

function notifyExistingInstance(retried) {
  let done = false;
  let retrying = false;
  let buf = "";

  const socket = net.createConnection(PIPE_NAME);
  const timer = setTimeout(() => {
    if (done) return;
    done = true;
    socket.destroy();
    process.exit(0);
  }, PIPE_CONNECT_TIMEOUT_MS);

  const finish = (code = 0) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    socket.destroy();
    process.exit(code);
  };

  socket.on("connect", () => {
    socket.write("FOCUS\n");
  });

  socket.on("data", (chunk) => {
    buf += chunk.toString("utf8");
    if (buf.includes("OK")) {
      finish(0);
    }
  });

  socket.on("error", (err) => {
    if (done || retrying) return;
    clearTimeout(timer);
    socket.destroy();
    if (!retried && (err.code === "ENOENT" || err.code === "ECONNREFUSED")) {
      retrying = true;
      setTimeout(() => acquireLock(true), PIPE_RETRY_DELAY_MS);
      return;
    }
    finish(0);
  });

  socket.on("close", () => {
    if (!retrying) finish(0);
  });
}

function acquireLock(retried = false) {
  const ls = net.createServer((socket) => {
    let buf = "";
    let handled = false;
    socket.on("error", () => {});
    socket.on("data", (chunk) => {
      if (handled) return;
      buf += chunk.toString("utf8");
      if (buf.length > 256) {
        handled = true;
        socket.destroy();
        return;
      }
      if (buf.includes("\n")) {
        const line = buf.split("\n")[0].trim();
        handled = true;
        if (line === "FOCUS") {
          socket.end("OK\n");
          handleFocusRequest();
        } else {
          socket.destroy();
        }
      }
    });
  });

  const onStartupError = (err) => {
    ls.removeListener("listening", onListening);
    try { ls.close(); } catch {}
    if (err && err.code === "EADDRINUSE") {
      notifyExistingInstance(retried);
      return;
    }
    startHttpServer();
  };

  const onListening = () => {
    ls.removeListener("error", onStartupError);
    ls.on("error", () => {});
    lockServer = ls;
    startHttpServer();
  };

  ls.once("error", onStartupError);
  ls.once("listening", onListening);
  ls.listen(PIPE_NAME);
}

acquireLock();
