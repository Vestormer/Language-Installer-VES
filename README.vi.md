# Language Installer VES

[🇺🇸 English](./README.md) | **🇻🇳 Tiếng Việt**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![Version: v1.0.1](https://img.shields.io/badge/Version-v1.0.1-00E5FF.svg)
![Languages: 42 Packs](https://img.shields.io/badge/Languages-42%20Packs-22C55E.svg)
![Works with: Antigravity CLI Control](https://img.shields.io/badge/Works%20with-Antigravity%20CLI%20Control-7C3AED.svg)
![Platform: Windows](https://img.shields.io/badge/Platform-Windows-0078D6.svg)

<p align="center">
  <img src="./assets/banner.png" width="760" alt="Language Installer VES" />
</p>

**Công cụ cài đặt và chuyển đổi đa ngôn ngữ** gọn nhẹ, không phụ thuộc thư viện ngoài — hỗ trợ dịch giao diện phần mềm sang đa dạng ngôn ngữ khác nhau.

> [!IMPORTANT]
> **Công cụ tích hợp đồng hành:** Đi kèm sẵn **42 gói ngôn ngữ hoàn chỉnh** dành cho **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)**, đồng thời hỗ trợ mở rộng gói ngôn ngữ cho các ứng dụng khác qua cấu trúc `packs/`.

---

## ✨ Tính Năng Nổi Bật

- **Dịch phần mềm sang đa dạng ngôn ngữ:** Chuyển đổi giao diện ứng dụng sang hầu hết các ngôn ngữ phổ biến; tích hợp sẵn **42 gói ngôn ngữ** cho **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** (`vi`, `en-US`, `en-GB`, `ja`, `ko`, `zh-CN`, `zh-TW`, `fr`, `de`, `es`, `ru`, `th`, `hi`, `ar`, `pt-BR`, `pt-PT`, v.v.).
- **Đồng bộ trọn bộ giao diện & tệp `.md` thông minh:** Cài đặt đồng bộ ngôn ngữ cho cả Dashboard, Chrome Extension lẫn tệp quy trình `.md` mặc định chỉ trong một thao tác.
- **Không phụ thuộc thư viện ngoài:** Chạy thuần **Node.js ESM** (không cần `npm install` gói nặng), thao tác trực quan qua giao diện web cục bộ.
- **Cấu trúc gói mở rộng (`packs/`):** Dễ dàng bổ sung ngôn ngữ mới hoặc đóng gói bản dịch cho phần mềm khác theo hướng dẫn tại `packs/TEMPLATE-GUIDE.md`.

---

## 💻 Yêu Cầu Hệ Thống

- **Hệ điều hành:** Windows 10 / 11 (64-bit)
- **Môi trường:** Node.js (ESM)
- **Ứng dụng đích:** **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** (hoặc ứng dụng tương thích theo mẫu `packs/`)

---

## 🚀 Bắt Đầu Nhanh (Windows)

1. Tải mã nguồn về máy:
   ```powershell
   git clone https://github.com/Vestormer/Language-Installer-VES.git
   ```
2. Khởi chạy **`Language Installer.exe`** (hoặc dùng dự phòng **`app/Start.vbs`** / **`app/Launch.cmd`** / `npm --prefix app start`).
3. Chọn thư mục cài đặt của **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** và chọn ngôn ngữ muốn áp dụng trên giao diện trình cài đặt.

---

## 🔒 Bảo Mật & Quyền Riêng Tư

- **100% Xử Lý Cục Bộ:** Chỉ cài đặt tệp ngôn ngữ trực tiếp trên máy người dùng, không thu thập dữ liệu hay gửi telemetry ra bên ngoài.
- **Kho mã nguồn sạch:** Tệp runtime (`app/.runtime/`), lối tắt `.lnk`, bộ nhớ đệm kiểm tra và `Backup/` đều được loại trừ qua `.gitignore`.

---

## ☕ Ủng Hộ Tác Giả

Nếu phần mềm mã nguồn mở miễn phí này giúp ích cho công việc hằng ngày của bạn, hãy tặng dự án một ngôi sao ⭐ hoặc mời tác giả một ly cà phê để tiếp thêm động lực duy trì và cập nhật nhé:

<details>
<summary><strong>☕ Mời tác giả ly cà phê (Quét mã VietQR)</strong></summary>

<p align="center">
  <br />
  <img src="./assets/qr-donate.jpg" width="240" alt="Ủng hộ Vestormer qua VietQR" />
  <br />
  <sub>Quét bằng ứng dụng ngân hàng bất kỳ (VietQR). Mọi sự ủng hộ dù nhỏ đều là nguồn động lực rất lớn — cảm ơn bạn thật nhiều! ❤️</sub>
</p>

</details>

---

## 📜 Ghi Nhận & Bản Quyền

- **Bản quyền:** [MIT License](./LICENSE) — `Copyright (c) 2026 Vestormer`
- **Kiến trúc:** Trình cài đặt đa ngôn ngữ cục bộ chạy thuần **Node.js ESM** cho **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** và các phần mềm mở rộng.
- **Tuyên bố miễn trừ & Thương hiệu:** Dự án mã nguồn mở cộng đồng độc lập, không trực thuộc, không liên kết và không được bảo trợ bởi Google hoặc Antigravity. Được cung cấp theo nguyên trạng (**"AS IS"**) dưới giấy phép MIT. *Windows và Node.js là thương hiệu thuộc chủ sở hữu tương ứng.*

<p align="center">
  <img src="./assets/logo.png" width="96" alt="Vestormer Logo" />
  <br />
  <sub>Built with passion by Vestormer · MIT License</sub>
</p>
