<div align="center">
  <img src="app/public/assets/author-logo-dark.png" alt="Vestormer Logo" width="72" />
  <h1>Language Installer VES</h1>
  <p><strong>Công cụ cài đặt và chuyển đổi đa ngôn ngữ cho phần mềm — hỗ trợ dịch giao diện sang nhiều ngôn ngữ khác nhau.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/version-v1.0.0-00e5ff?style=flat-square" alt="v1.0.0" />
    <img src="https://img.shields.io/badge/languages-42%20packs-22c55e?style=flat-square" alt="42 Languages" />
    <img src="https://img.shields.io/badge/works%20with-Antigravity--CLI--Control-7c3aed?style=flat-square" alt="Works with Antigravity CLI Control" />
    <img src="https://img.shields.io/badge/platform-Windows-0078D6?style=flat-square" alt="Windows" />
  </p>
</div>

> **Liên kết tích hợp:**
> Công cụ này đi chung và hỗ trợ cài gói ngôn ngữ trực tiếp cho **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** (cùng khả năng mở rộng gói ngôn ngữ cho các ứng dụng khác).

---

## Tính năng chính

- **Dịch phần mềm sang đa dạng ngôn ngữ:** Hỗ trợ chuyển đổi giao diện ứng dụng sang hầu hết các ngôn ngữ phổ biến; đi kèm sẵn **42 gói ngôn ngữ** cho [Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control) (`vi`, `en-US`, `en-GB`, `ja`, `ko`, `zh-CN`, `zh-TW`, `fr`, `de`, `es`, `ru`, `th`, `hi`, `ar`, `pt-BR`, `pt-PT`, v.v.).
- **Đồng bộ trọn bộ giao diện & tệp `.md` thông minh:** Cài đặt đồng bộ cả tệp ngôn ngữ ứng dụng/Extension lẫn tệp quy trình `.md` mặc định theo đúng ngôn ngữ đã chọn.
- **Gọn nhẹ, không phụ thuộc thư viện ngoài:** Chạy thuần **Node.js ESM** (không cần cài thêm gói `npm` nặng), thao tác nhanh qua giao diện web cục bộ.
- **Cấu trúc gói mở rộng (`packs/`):** Dễ dàng bổ sung ngôn ngữ mới hoặc tạo gói dịch cho phần mềm khác theo hướng dẫn tại `packs/TEMPLATE-GUIDE.md`.

---

## Bắt đầu nhanh

1. Tải mã nguồn về máy (yêu cầu Windows & Node.js):
   ```powershell
   git clone https://github.com/Vestormer/Language-Installer-VES.git
   ```
2. Khởi chạy **`app/Start.vbs`** hoặc **`app/Launch.cmd`** (hoặc `npm --prefix app start`).
3. Chọn thư mục cài đặt của **[Antigravity-CLI-Control](https://github.com/Vestormer/Antigravity-CLI-Control)** và ngôn ngữ muốn áp dụng trên giao diện trình cài đặt.
