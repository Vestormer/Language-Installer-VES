// International BCP-47 / ISO language list, sorted strictly A-Z by code.
export const LANGUAGES = [
  { code: "ar", name: "Arabic", native: "العربية", region: "Global" },
  { code: "bg", name: "Bulgarian", native: "Български", region: "BG" },
  { code: "bn", name: "Bengali", native: "বাংলা", region: "BD / IN" },
  { code: "ca", name: "Catalan", native: "Català", region: "ES" },
  { code: "cs", name: "Czech", native: "Čeština", region: "CZ" },
  { code: "da", name: "Danish", native: "Dansk", region: "DK" },
  { code: "de", name: "German", native: "Deutsch", region: "DE / AT / CH" },
  { code: "el", name: "Greek", native: "Ελληνικά", region: "GR" },
  { code: "en-GB", name: "English (UK)", native: "English (UK)", region: "UK" },
  { code: "en-US", name: "English (US)", native: "English (US)", region: "US" },
  { code: "es", name: "Spanish", native: "Español", region: "ES / LATAM" },
  { code: "et", name: "Estonian", native: "Eesti", region: "EE" },
  { code: "fa", name: "Persian", native: "فارسی", region: "IR" },
  { code: "fi", name: "Finnish", native: "Suomi", region: "FI" },
  { code: "fr", name: "French", native: "Français", region: "FR / CA / BE" },
  { code: "he", name: "Hebrew", native: "עברית", region: "IL" },
  { code: "hi", name: "Hindi", native: "हिन्दी", region: "IN" },
  { code: "hr", name: "Croatian", native: "Hrvatski", region: "HR" },
  { code: "hu", name: "Hungarian", native: "Magyar", region: "HU" },
  { code: "id", name: "Indonesian", native: "Bahasa Indonesia", region: "ID" },
  { code: "it", name: "Italian", native: "Italiano", region: "IT" },
  { code: "ja", name: "Japanese", native: "日本語", region: "JP" },
  { code: "ko", name: "Korean", native: "한국어", region: "KR" },
  { code: "lt", name: "Lithuanian", native: "Lietuvių", region: "LT" },
  { code: "lv", name: "Latvian", native: "Latviešu", region: "LV" },
  { code: "ms", name: "Malay", native: "Bahasa Melayu", region: "MY" },
  { code: "nb", name: "Norwegian Bokmål", native: "Norsk bokmål", region: "NO" },
  { code: "nl", name: "Dutch", native: "Nederlands", region: "NL / BE" },
  { code: "pl", name: "Polish", native: "Polski", region: "PL" },
  { code: "pt-BR", name: "Portuguese (Brazil)", native: "Português (Brasil)", region: "BR" },
  { code: "pt-PT", name: "Portuguese (Portugal)", native: "Português (Portugal)", region: "PT" },
  { code: "ro", name: "Romanian", native: "Română", region: "RO" },
  { code: "ru", name: "Russian", native: "Русский", region: "RU" },
  { code: "sk", name: "Slovak", native: "Slovenčina", region: "SK" },
  { code: "sl", name: "Slovenian", native: "Slovenščina", region: "SI" },
  { code: "sv", name: "Swedish", native: "Svenska", region: "SE" },
  { code: "th", name: "Thai", native: "ไทย", region: "TH" },
  { code: "tr", name: "Turkish", native: "Türkçe", region: "TR" },
  { code: "uk", name: "Ukrainian", native: "Українська", region: "UA" },
  { code: "vi", name: "Vietnamese", native: "Tiếng Việt", region: "VN" },
  { code: "zh-CN", name: "Chinese (Simplified)", native: "简体中文", region: "CN / SG" },
  { code: "zh-TW", name: "Chinese (Traditional)", native: "繁體中文", region: "TW / HK" },
];

export const DEFAULT_LANG = "en-GB";

const EN_UI = {
  appTitle: "Language Installer",
  welcomeEyebrow: "LANGUAGE PACK SETUP",
  welcomeTitle: "Choose your language",
  searchPlaceholder: "Search language, native name, or code...",
  noResults: "No matching language found.",
  defaultBadge: "Default",
  continueBtn: "Continue",
  previewBadge: "Ready to install",
  catalogTitle: "Select software",
  softwareSearchPlaceholder: "Smart search software or edition (e.g. Antigravity, Cyberpunk)...",
  softwareNoResults: "No matching software found.",
  clearSearchBtn: "Clear search",
  editionsLabel: "editions",
  openBtn: "Open versions",
  backBtn: "Back to software",
  versionsSub: "Verify the target folder below, then install the selected language pack safely.",
  selectedLangLabel: "Target language",
  applyBtn: "Install language",
  applyingBtn: "Installing...",
  packUnavailableBtn: "Pack not available yet",
  packReadyBadge: "Pack ready",
  packSoonBadge: "Coming soon",
  targetFolderLabel: "Target folder",
  browseBtn: "Change folder...",
  detectedInstalled: "Installed app",
  detectedRepo: "Source folder",
  currentLangLabel: "Current language:",
  targetNotFound: "Installation not detected automatically. Click Change folder to select Antigravity CLI Control Cyberpunk.",
  futureTitle: "More software packs",
  futureDesc: "Ready to add more applications.",
  futureTag: "Extensible",
  footerCredit: "Developed by Vestormer",
  applyOkPrefix: "Installed successfully:",
  applyOkHintOnline: "Backend updated live (press F5 on Dashboard). Reload the Chrome Extension & reopen the Tray icon to refresh all labels.",
  applyOkHintOffline: "Verified 4/4 files (SHA-256). Open Antigravity CLI Control Cyberpunk and reload the Chrome Extension.",
  applyRolledBack: "Error detected — all files were automatically rolled back safely:",
  retryRollbackBtn: "Retry Rollback",
  pendingRecoveryMsg: "An interrupted installation was detected. Click Retry Rollback to restore the original files.",
  previewError: "Could not reach local installer server.",
};

const VI_UI = {
  appTitle: "Language Installer",
  welcomeEyebrow: "CÀI ĐẶT GÓI NGÔN NGỮ",
  welcomeTitle: "Chọn ngôn ngữ của bạn",
  searchPlaceholder: "Tìm tên ngôn ngữ, bản địa hoặc mã...",
  noResults: "Không tìm thấy ngôn ngữ phù hợp.",
  defaultBadge: "Mặc định",
  continueBtn: "Tiếp tục",
  previewBadge: "Sẵn sàng cài đặt",
  catalogTitle: "Chọn phần mềm",
  softwareSearchPlaceholder: "Tìm kiếm thông minh phần mềm hoặc phiên bản (vd: Antigravity, Cyberpunk)...",
  softwareNoResults: "Không tìm thấy phần mềm phù hợp.",
  clearSearchBtn: "Xóa tìm kiếm",
  editionsLabel: "phiên bản",
  openBtn: "Xem phiên bản",
  backBtn: "Quay lại danh sách",
  versionsSub: "Kiểm tra đúng thư mục đích bên dưới, sau đó cài gói ngôn ngữ an toàn.",
  selectedLangLabel: "Ngôn ngữ đích",
  applyBtn: "Cài ngôn ngữ",
  applyingBtn: "Đang cài đặt...",
  packUnavailableBtn: "Chưa có gói ngôn ngữ",
  packReadyBadge: "Có sẵn gói",
  packSoonBadge: "Chưa có gói",
  targetFolderLabel: "Thư mục đích",
  browseBtn: "Chọn thư mục...",
  detectedInstalled: "Bản đã cài đặt",
  detectedRepo: "Thư mục mã nguồn",
  currentLangLabel: "Ngôn ngữ hiện tại:",
  targetNotFound: "Chưa tự tìm thấy thư mục cài đặt. Bấm Chọn thư mục để trỏ tới Antigravity CLI Control Cyberpunk.",
  futureTitle: "Mở rộng thêm phần mềm",
  futureDesc: "Sẵn sàng bổ sung thêm phần mềm mới.",
  futureTag: "Mở rộng",
  footerCredit: "Phát triển bởi Vestormer",
  applyOkPrefix: "Cài đặt thành công:",
  applyOkHintOnline: "Backend đã tự cập nhật ngay (bấm F5 ở Dashboard). Hãy tải lại Tiện ích Chrome và mở lại biểu tượng Khay hệ thống.",
  applyOkHintOffline: "Đã xác minh đủ 4/4 tệp (SHA-256). Hãy mở Antigravity CLI Control Cyberpunk và tải lại Tiện ích Chrome.",
  applyRolledBack: "Phát hiện lỗi — toàn bộ tệp đã được tự động hoàn tác an toàn:",
  retryRollbackBtn: "Thử hoàn tác lại",
  pendingRecoveryMsg: "Phát hiện phiên cài bị gián đoạn trước đó. Bấm Thử hoàn tác lại để khôi phục tệp gốc.",
  previewError: "Không kết nối được máy chủ cài đặt cục bộ.",
};

export const UI_TEXT = {
  "en-GB": EN_UI,
  en: EN_UI,
  vi: VI_UI,
};

export function getUiText(code) {
  return UI_TEXT[code] || EN_UI;
}

export function findLanguage(code) {
  return LANGUAGES.find((item) => item.code === code) || LANGUAGES.find((item) => item.code === DEFAULT_LANG);
}

export function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}
