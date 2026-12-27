import { DEFAULT_LANG, LANGUAGES, findLanguage, getUiText, normalizeSearch } from "./languages.js";
import { SOFTWARE_CATALOG } from "./catalog.js";

const $ = (id) => document.getElementById(id);
const els = {
  welcomeView: $("welcomeView"),
  welcomeEyebrow: $("welcomeEyebrow"),
  welcomeTitle: $("welcomeTitle"),
  langDropdown: $("langDropdown"),
  langTrigger: $("langTrigger"),
  triggerCode: $("triggerCode"),
  triggerText: $("triggerText"),
  langPopover: $("langPopover"),
  langSearch: $("langSearch"),
  langList: $("langList"),
  langEmpty: $("langEmpty"),
  continueBtn: $("continueBtn"),
  appView: $("appView"),
  appTitle: $("appTitle"),
  previewBadge: $("previewBadge"),
  changeLangBtn: $("changeLangBtn"),
  activeLangCode: $("activeLangCode"),
  activeLangName: $("activeLangName"),
  softwareView: $("softwareView"),
  catalogTitle: $("catalogTitle"),
  softwareSearch: $("softwareSearch"),
  softwareSearchClear: $("softwareSearchClear"),
  softwareGrid: $("softwareGrid"),
  softwareEmpty: $("softwareEmpty"),
  softwareEmptyText: $("softwareEmptyText"),
  softwareEmptyReset: $("softwareEmptyReset"),
  versionsView: $("versionsView"),
  backBtn: $("backBtn"),
  backBtnText: $("backBtnText"),
  targetLangChip: $("targetLangChip"),
  versionsLogoSlot: $("versionsLogoSlot"),
  versionsTitle: $("versionsTitle"),
  versionsSub: $("versionsSub"),
  targetBar: $("targetBar"),
  targetFolderLabel: $("targetFolderLabel"),
  targetLayoutBadge: $("targetLayoutBadge"),
  targetCurrentLang: $("targetCurrentLang"),
  targetPathText: $("targetPathText"),
  browseTargetBtn: $("browseTargetBtn"),
  statusBanner: $("statusBanner"),
  versionsGrid: $("versionsGrid"),
  footerCredit: $("footerCredit"),
};

const state = {
  lang: DEFAULT_LANG,
  open: false,
  filtered: LANGUAGES.slice(),
  activeIndex: 0,
  softwareQuery: "",
  selectedSoftwareId: null,
  availablePacks: [],
  targetPath: "",
  inspection: null,
  pendingRecovery: false,
  detectLoading: false,
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function localizedField(obj) {
  if (!obj) return "";
  if (typeof obj === "string") return obj;
  const base = String(state.lang || "").split("-")[0];
  return obj[state.lang] || obj[base] || obj.en || obj.vi || "";
}

function isEditableTarget(target) {
  if (!target || !(target instanceof Element)) return false;
  return Boolean(target.closest("input, textarea"));
}

function setupSelectionLock() {
  const blockOutsideInput = (e) => {
    if (!isEditableTarget(e.target)) e.preventDefault();
  };
  document.addEventListener("selectstart", blockOutsideInput);
  document.addEventListener("copy", blockOutsideInput);
  document.addEventListener("cut", blockOutsideInput);
  document.addEventListener("contextmenu", blockOutsideInput);
  document.addEventListener("dragstart", (e) => e.preventDefault());
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && !isEditableTarget(e.target)) {
      const k = e.key.toLowerCase();
      if (k === "c" || k === "a" || k === "x") e.preventDefault();
    }
  });
}

function fillLogoSlot(slot, sw) {
  slot.textContent = "";
  slot.classList.toggle("has-logo", Boolean(sw.logo));
  if (sw.logo) {
    const img = el("img", "app-logo-img");
    img.src = sw.logo;
    img.alt = sw.name;
    img.draggable = false;
    slot.appendChild(img);
  } else {
    slot.textContent = "LOGO";
  }
}

function matchesSoftware(sw, query) {
  const q = normalizeSearch(query);
  if (!q) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  const haystack = normalizeSearch([
    sw.id,
    sw.name,
    sw.category,
    ...(sw.keywords || []),
    ...sw.versions.flatMap((v) => [v.id, v.name, v.tag]),
  ].join(" "));
  return tokens.every((tok) => haystack.includes(tok));
}

function updateLabels() {
  const t = getUiText(state.lang);
  const lang = findLanguage(state.lang);
  document.documentElement.lang = lang.code;
  document.title = t.appTitle;
  els.welcomeEyebrow.textContent = t.welcomeEyebrow;
  els.welcomeTitle.textContent = t.welcomeTitle;
  els.langSearch.placeholder = t.searchPlaceholder;
  els.langEmpty.textContent = t.noResults;
  els.continueBtn.textContent = t.continueBtn;
  els.appTitle.textContent = t.appTitle;
  els.previewBadge.textContent = t.previewBadge;
  els.catalogTitle.textContent = t.catalogTitle;
  els.softwareSearch.placeholder = t.softwareSearchPlaceholder;
  els.softwareEmptyText.textContent = t.softwareNoResults;
  els.softwareEmptyReset.textContent = t.clearSearchBtn;
  els.backBtnText.textContent = t.backBtn;
  els.versionsSub.textContent = t.versionsSub;
  els.targetFolderLabel.textContent = t.targetFolderLabel;
  els.browseTargetBtn.textContent = t.browseBtn;
  els.footerCredit.textContent = t.footerCredit;
  els.triggerCode.textContent = lang.code;
  els.triggerText.textContent = lang.name === lang.native ? lang.name : `${lang.name} — ${lang.native}`;
  els.activeLangCode.textContent = lang.code;
  els.activeLangName.textContent = lang.name;
  els.targetLangChip.textContent = `${t.selectedLangLabel}: ${lang.code} · ${lang.native}`;
  renderTargetBar();
}

function renderLangList() {
  const t = getUiText(state.lang);
  els.langList.textContent = "";
  const hasItems = state.filtered.length > 0;
  els.langEmpty.hidden = hasItems;
  if (!hasItems) return;
  if (state.activeIndex >= state.filtered.length) state.activeIndex = 0;

  state.filtered.forEach((item, idx) => {
    const li = el("li", "lang-option");
    li.setAttribute("role", "option");
    li.setAttribute("aria-selected", String(item.code === state.lang));
    if (item.code === state.lang) li.classList.add("is-selected");
    if (idx === state.activeIndex) li.classList.add("is-active");

    const main = el("div", "opt-main");
    main.appendChild(el("span", "code-pill", item.code));
    const names = el("div", "opt-names");
    names.appendChild(el("span", "opt-title", item.native));
    names.appendChild(el("span", "opt-sub", `${item.name} · ${item.region}`));
    main.appendChild(names);
    li.appendChild(main);

    if (item.code === DEFAULT_LANG) {
      li.appendChild(el("span", "opt-badge", t.defaultBadge));
    }

    li.addEventListener("mouseenter", () => {
      state.activeIndex = idx;
      highlightActive();
    });
    li.addEventListener("click", () => selectLanguage(item.code));
    els.langList.appendChild(li);
  });
}

function highlightActive() {
  const rows = els.langList.children;
  for (let i = 0; i < rows.length; i += 1) {
    rows[i].classList.toggle("is-active", i === state.activeIndex);
  }
}

function setDropdownOpen(nextOpen) {
  state.open = nextOpen;
  els.langPopover.hidden = !nextOpen;
  els.langTrigger.setAttribute("aria-expanded", String(nextOpen));
  if (nextOpen) {
    els.langSearch.value = "";
    state.filtered = LANGUAGES.slice();
    const selIdx = state.filtered.findIndex((i) => i.code === state.lang);
    state.activeIndex = selIdx >= 0 ? selIdx : 0;
    renderLangList();
    els.langSearch.focus();
    els.langList.children[state.activeIndex]?.scrollIntoView({ block: "nearest" });
  }
}

function filterLanguages(query) {
  const q = normalizeSearch(query);
  state.filtered = !q
    ? LANGUAGES.slice()
    : LANGUAGES.filter((item) =>
        normalizeSearch(`${item.code} ${item.name} ${item.native} ${item.region}`).includes(q)
      );
  state.activeIndex = 0;
  renderLangList();
}

function selectLanguage(code) {
  state.lang = code;
  updateLabels();
  renderSoftwareGrid();
  if (state.selectedSoftwareId) renderVersionsView(state.selectedSoftwareId, false);
  setDropdownOpen(false);
  els.langTrigger.focus();
}

function renderSoftwareGrid() {
  const t = getUiText(state.lang);
  const query = state.softwareQuery.trim();
  els.softwareSearchClear.hidden = !query;
  els.softwareGrid.textContent = "";

  const matched = SOFTWARE_CATALOG.filter((sw) => matchesSoftware(sw, query));
  els.softwareEmpty.hidden = matched.length > 0;
  if (!matched.length) return;

  matched.forEach((sw) => {
    const card = el("article", "app-card");
    const head = el("div", "app-card-head");
    const identity = el("div", "app-identity");
    const logoSlot = el("div", "app-logo-slot");
    logoSlot.setAttribute("aria-hidden", "true");
    fillLogoSlot(logoSlot, sw);
    identity.appendChild(logoSlot);

    const info = el("div");
    info.appendChild(el("h3", "app-card-title", sw.name));
    if (sw.category) info.appendChild(el("p", "app-card-meta", sw.category));
    identity.appendChild(info);

    head.appendChild(identity);
    const editionLabel = sw.versions.length === 1 && state.lang !== "vi" ? "edition" : t.editionsLabel;
    head.appendChild(el("span", "badge badge-ready", `${sw.versions.length} ${editionLabel}`));
    card.appendChild(head);

    const foot = el("div", "app-card-foot");
    const btn = el("button", "btn btn-primary btn-sm", t.openBtn);
    btn.type = "button";
    btn.addEventListener("click", () => renderVersionsView(sw.id, true));
    foot.appendChild(btn);
    card.appendChild(foot);
    els.softwareGrid.appendChild(card);
  });

  if (!query) {
    const future = el("article", "app-card is-future");
    const fHead = el("div", "app-card-head");
    fHead.appendChild(el("h3", "app-card-title", t.futureTitle));
    fHead.appendChild(el("span", "badge badge-muted", t.futureTag));
    future.appendChild(fHead);
    future.appendChild(el("p", "app-card-desc", t.futureDesc));
    els.softwareGrid.appendChild(future);
  }
}

function showStatusBanner(message, kind = "success", retryRollback = false) {
  const t = getUiText(state.lang);
  els.statusBanner.textContent = message;
  els.statusBanner.classList.remove("is-error", "is-success");
  els.statusBanner.classList.add(kind === "error" ? "is-error" : "is-success");
  if (retryRollback) {
    const retryBtn = el("button", "btn btn-outline btn-sm btn-retry", t.retryRollbackBtn);
    retryBtn.type = "button";
    retryBtn.addEventListener("click", () => runRetryRollback(retryBtn));
    els.statusBanner.appendChild(retryBtn);
  }
  els.statusBanner.hidden = false;
}

function renderTargetBar() {
  const t = getUiText(state.lang);
  const insp = state.inspection;
  const displayPath = insp?.targetPath || state.targetPath || "";
  els.targetPathText.textContent = displayPath || "—";
  els.targetPathText.title = displayPath;

  const layout = insp?.layout || "";
  if (layout === "installed" || layout === "repo") {
    els.targetLayoutBadge.textContent = layout === "installed" ? t.detectedInstalled : t.detectedRepo;
    els.targetLayoutBadge.hidden = false;
  } else {
    els.targetLayoutBadge.hidden = true;
  }

  const currentLang = insp?.currentLocaleName
    ? `${insp.currentLocaleName} (${insp.currentLocale})`
    : (insp?.currentLocale || insp?.currentLanguage || insp?.activeLanguage || insp?.locale || "");
  if (currentLang) {
    els.targetCurrentLang.textContent = `${t.currentLangLabel} ${currentLang}`;
    els.targetCurrentLang.hidden = false;
  } else {
    els.targetCurrentLang.hidden = true;
  }

  if (state.pendingRecovery) {
    showStatusBanner(t.pendingRecoveryMsg, "error", true);
  } else if (insp && !insp.ok) {
    showStatusBanner(insp.error || t.targetNotFound, "error", false);
  } else if (!state.detectLoading && state.selectedSoftwareId && !displayPath) {
    showStatusBanner(t.targetNotFound, "error", false);
  } else if (insp?.ok && els.statusBanner.classList.contains("is-error")) {
    els.statusBanner.hidden = true;
    els.statusBanner.classList.remove("is-error");
  }
}

function renderVersionsCards(sw) {
  const t = getUiText(state.lang);
  const hasPack = state.availablePacks.some((p) => p.locale === state.lang);
  els.versionsGrid.textContent = "";
  sw.versions.forEach((ver) => {
    const card = el("article", "app-card");
    const head = el("div", "app-card-head");
    const info = el("div");
    info.appendChild(el("h3", "app-card-title", ver.name));
    info.appendChild(el("p", "app-card-meta", ver.tag));
    head.appendChild(info);
    head.appendChild(
      el("span", hasPack ? "badge badge-ready" : "badge badge-soon", hasPack ? t.packReadyBadge : t.packSoonBadge)
    );
    card.appendChild(head);
    card.appendChild(el("p", "app-card-desc", localizedField(ver.detail)));

    const foot = el("div", "app-card-foot");
    const btn = el("button", "btn btn-primary btn-sm", hasPack ? t.applyBtn : t.packUnavailableBtn);
    btn.type = "button";
    btn.disabled = !hasPack || !state.inspection?.ok || state.pendingRecovery;
    btn.addEventListener("click", () => applyLanguage(sw, ver, btn));
    foot.appendChild(btn);
    card.appendChild(foot);
    els.versionsGrid.appendChild(card);
  });
}

async function refreshTargetAndPacks(softwareId, edition = "cyberpunk", customPath = "") {
  state.detectLoading = true;
  try {
    const packsUrl = `/api/packs?softwareId=${encodeURIComponent(softwareId)}`;
    let detectUrl = `/api/detect?softwareId=${encodeURIComponent(softwareId)}&edition=${encodeURIComponent(edition)}`;
    if (customPath) detectUrl += `&targetPath=${encodeURIComponent(customPath)}`;
    const [packsRes, detectRes] = await Promise.all([fetch(packsUrl), fetch(detectUrl)]);
    const packsData = await packsRes.json();
    const detectData = await detectRes.json();
    if (packsRes.ok && packsData.ok !== false) {
      state.availablePacks = Array.isArray(packsData.packs) ? packsData.packs : [];
    }
    if (detectRes.ok) {
      const insp = detectData.inspection || detectData;
      state.inspection = insp;
      state.targetPath = insp?.targetPath || detectData.targetPath || customPath || "";
      state.pendingRecovery = Boolean(detectData.pendingRecovery || insp?.pendingRecovery);
    }
  } catch {
    showStatusBanner(getUiText(state.lang).previewError, "error", false);
  } finally {
    state.detectLoading = false;
    renderTargetBar();
    const sw = SOFTWARE_CATALOG.find((item) => item.id === state.selectedSoftwareId);
    if (sw) renderVersionsCards(sw);
  }
}

function renderVersionsView(softwareId, clearBanner = true) {
  const sw = SOFTWARE_CATALOG.find((item) => item.id === softwareId);
  if (!sw) return;
  state.selectedSoftwareId = softwareId;
  els.softwareView.hidden = true;
  els.versionsView.hidden = false;
  fillLogoSlot(els.versionsLogoSlot, sw);
  els.versionsTitle.textContent = sw.name;
  if (clearBanner) {
    state.detectLoading = true;
    els.statusBanner.hidden = true;
    els.statusBanner.classList.remove("is-error", "is-success");
  }
  renderTargetBar();
  renderVersionsCards(sw);
  if (clearBanner) {
    const edition = sw.versions[0]?.id || "cyberpunk";
    refreshTargetAndPacks(sw.id, edition, state.targetPath);
  }
}

async function runRetryRollback(btn) {
  const t = getUiText(state.lang);
  btn.disabled = true;
  try {
    const res = await fetch("/api/retry-rollback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetPath: state.targetPath }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || data.message || "Rollback failed");
    state.pendingRecovery = false;
    const sw = SOFTWARE_CATALOG.find((item) => item.id === state.selectedSoftwareId);
    if (sw) await refreshTargetAndPacks(sw.id, sw.versions[0]?.id || "cyberpunk", state.targetPath);
    showStatusBanner(data.message || "Rollback completed.", "success", false);
  } catch (err) {
    showStatusBanner(err.message || t.previewError, "error", true);
    btn.disabled = false;
  }
}

async function applyLanguage(sw, ver, btn) {
  const t = getUiText(state.lang);
  btn.disabled = true;
  btn.textContent = t.applyingBtn;
  els.statusBanner.hidden = true;
  els.statusBanner.classList.remove("is-error", "is-success");
  try {
    const res = await fetch("/api/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        softwareId: sw.id,
        versionId: ver.id,
        language: state.lang,
        targetPath: state.targetPath,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      const msg = data.rolledBack
        ? `${t.applyRolledBack} ${data.error || data.message || ""}`.trim()
        : data.error || data.message || "Install failed";
      const canRetry = Boolean(data.rollbackResult?.canRetryRollback);
      if (canRetry) state.pendingRecovery = true;
      showStatusBanner(msg, "error", canRetry);
      return;
    }
    const lang = findLanguage(state.lang);
    const hint = data.serverOnline ? t.applyOkHintOnline : t.applyOkHintOffline;
    showStatusBanner(`${t.applyOkPrefix} ${sw.name} (${ver.name}) → ${lang.code} · ${lang.native}. ${hint}`, "success", false);
    await refreshTargetAndPacks(sw.id, ver.id, state.targetPath);
  } catch {
    showStatusBanner(t.previewError, "error", false);
  } finally {
    btn.textContent = state.availablePacks.some((p) => p.locale === state.lang) ? t.applyBtn : t.packUnavailableBtn;
    btn.disabled = !state.availablePacks.some((p) => p.locale === state.lang) || !state.inspection?.ok || state.pendingRecovery;
  }
}

function enterApp() {
  setDropdownOpen(false);
  document.body.classList.add("is-in-app");
  els.welcomeView.hidden = true;
  els.appView.hidden = false;
  els.versionsView.hidden = true;
  els.softwareView.hidden = false;
  state.selectedSoftwareId = null;
}

function returnToWelcome() {
  document.body.classList.remove("is-in-app");
  els.appView.hidden = true;
  els.welcomeView.hidden = false;
  els.langTrigger.focus();
}

function clearSoftwareSearch() {
  state.softwareQuery = "";
  els.softwareSearch.value = "";
  renderSoftwareGrid();
  els.softwareSearch.focus();
}

function connectLifecycle() {
  try { new EventSource("/api/events"); } catch { /* noop */ }
  const notifyClose = () => {
    try { navigator.sendBeacon("/api/close"); } catch { /* noop */ }
  };
  window.addEventListener("pagehide", notifyClose);
  window.addEventListener("beforeunload", notifyClose);
}

els.langTrigger.addEventListener("click", () => setDropdownOpen(!state.open));
els.langSearch.addEventListener("input", (e) => filterLanguages(e.target.value));
els.langSearch.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" && state.filtered.length) {
    e.preventDefault();
    state.activeIndex = (state.activeIndex + 1) % state.filtered.length;
    highlightActive();
    els.langList.children[state.activeIndex]?.scrollIntoView({ block: "nearest" });
  } else if (e.key === "ArrowUp" && state.filtered.length) {
    e.preventDefault();
    state.activeIndex = (state.activeIndex - 1 + state.filtered.length) % state.filtered.length;
    highlightActive();
    els.langList.children[state.activeIndex]?.scrollIntoView({ block: "nearest" });
  } else if (e.key === "Enter" && state.filtered[state.activeIndex]) {
    e.preventDefault();
    selectLanguage(state.filtered[state.activeIndex].code);
  } else if (e.key === "Escape") {
    setDropdownOpen(false);
    els.langTrigger.focus();
  }
});

els.softwareSearch.addEventListener("input", (e) => {
  state.softwareQuery = e.target.value;
  renderSoftwareGrid();
});
els.softwareSearch.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.softwareQuery) clearSoftwareSearch();
});
els.softwareSearchClear.addEventListener("click", clearSoftwareSearch);
els.softwareEmptyReset.addEventListener("click", clearSoftwareSearch);

document.addEventListener("click", (e) => {
  if (state.open && !els.langDropdown.contains(e.target)) setDropdownOpen(false);
});
els.browseTargetBtn.addEventListener("click", async () => {
  const t = getUiText(state.lang);
  els.browseTargetBtn.disabled = true;
  try {
    const res = await fetch("/api/browse-target", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initialDir: state.targetPath, edition: "cyberpunk" }),
    });
    const data = await res.json();
    if (!data.canceled && !data.cancelled && data.path) {
      state.targetPath = data.path;
      state.inspection = data.inspection || null;
      state.pendingRecovery = Boolean(data.pendingRecovery || data.inspection?.pendingRecovery);
      els.statusBanner.hidden = true;
      renderTargetBar();
      const sw = SOFTWARE_CATALOG.find((item) => item.id === state.selectedSoftwareId);
      if (sw) renderVersionsCards(sw);
    }
  } catch {
    showStatusBanner(t.previewError, "error", false);
  } finally {
    els.browseTargetBtn.disabled = false;
  }
});

els.continueBtn.addEventListener("click", enterApp);
els.changeLangBtn.addEventListener("click", returnToWelcome);
els.backBtn.addEventListener("click", () => {
  els.versionsView.hidden = true;
  els.softwareView.hidden = false;
  state.selectedSoftwareId = null;
});

setupSelectionLock();
updateLabels();
renderSoftwareGrid();
connectLifecycle();
