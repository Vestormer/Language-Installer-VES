# Language Installer VES

**🇺🇸 English** | [🇻🇳 Tiếng Việt](./README.vi.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![Version: v1.0.1](https://img.shields.io/badge/Version-v1.0.1-00E5FF.svg)
![Languages: 42 Packs](https://img.shields.io/badge/Languages-42%20Packs-22C55E.svg)
![Works with: Antigravity CLI Control](https://img.shields.io/badge/Works%20with-Antigravity%20CLI%20Control-7C3AED.svg)
![Platform: Windows](https://img.shields.io/badge/Platform-Windows-0078D6.svg)

<p align="center">
  <img src="./assets/banner.png" width="760" alt="Language Installer VES" />
</p>

A lightweight, zero-dependency **multi-language installer & translator** for desktop software — capable of translating app interfaces into almost any language.

> [!IMPORTANT]
> **Integrated Companion Tool:** Ships with **42 built-in language packs** specifically tailored for **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)**, while supporting extensible language packs for other apps via `packs/`.

---

## ✨ Key Features

- **Multi-Language Software Translation:** Switch application interfaces into a wide range of languages effortlessly; includes **42 pre-built language packs** for **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** (`vi`, `en-US`, `en-GB`, `ja`, `ko`, `zh-CN`, `zh-TW`, `fr`, `de`, `es`, `ru`, `th`, `hi`, `ar`, `pt-BR`, `pt-PT`, and more).
- **Synchronized UI & Smart `.md` Packs:** Installs matching locale files across the Dashboard, Chrome Extension, and default smart `.md` workflow templates in one step.
- **Zero External Dependencies:** Powered by pure **Node.js ESM** (no heavy `npm install` required) with a clean local web installer interface.
- **Extensible Pack Structure (`packs/`):** Easily add new languages or create translation packs for other applications following `packs/TEMPLATE-GUIDE.md`.

---

## 💻 System Requirements

- **OS:** Windows 10 / 11 (64-bit)
- **Runtime:** Node.js (ESM)
- **Target App:** **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** (or any compatible app using the `packs/` template)

---

## 🚀 Quick Start (Windows)

1. Clone this repository:
   ```powershell
   git clone https://github.com/Vestormer/Language-Installer-VES.git
   ```
2. Launch **`Language Installer.exe`** (or fallback via **`app/Start.vbs`** / **`app/Launch.cmd`** / `npm --prefix app start`).
3. Select your **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** installation folder and pick the target language in the installer UI.

---

## 🔒 Security & Privacy

- **100% Local File Operation:** Applies language packs directly on your machine with zero telemetry, zero analytics, and zero external data collection.
- **Clean Repository:** Local runtime files (`app/.runtime/`), shortcuts, audit caches, and `Backup/` are excluded via `.gitignore`.

---

## ☕ Support the Author

If this free open-source tool saves you time or helps your daily workflow, you can support the author by starring ⭐ the repository or buying me a coffee:

<details>
<summary><strong>☕ Buy Me a Coffee (Vietnam Bank / VietQR)</strong></summary>

<p align="center">
  <br />
  <img src="./assets/qr-donate.jpg" width="240" alt="Support Vestormer via VietQR" />
  <br />
  <sub>Scan with any Vietnamese banking app (VietQR). Every coffee helps keep these tools free &amp; actively maintained — thank you! ❤️</sub>
</p>

</details>

---

## 📜 Credits & License

- **License:** [MIT License](./LICENSE) — `Copyright (c) 2026 Vestormer`
- **Architecture:** Zero-dependency **Node.js ESM** local multi-language installer built for **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** and extensible desktop apps.
- **Disclaimer & Trademarks:** Independent community open-source project; not affiliated with, endorsed by, or sponsored by Google or Antigravity. Provided **"AS IS"** under the MIT License. *Windows and Node.js are trademarks of their respective owners.*

<p align="center">
  <img src="./assets/logo.png" width="96" alt="Vestormer Logo" />
  <br />
  <sub>Built with passion by Vestormer · MIT License</sub>
</p>
