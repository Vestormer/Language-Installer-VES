# LANGUAGE PACK TEMPLATE GUIDE — ANTIGRAVITY CLI CONTROL (CYBERPUNK EDITION)

Tài liệu chuẩn hóa để nhân rộng nhanh từ khuôn mẫu `en-GB` & `vi` lên hàng trăm ngôn ngữ (`n/200–300`) mà không sửa mã nguồn ứng dụng đích.

## 1. Cấu trúc bắt buộc cho mỗi gói ngôn ngữ

Mỗi ngôn ngữ `<locale>` (theo chuẩn BCP-47, ví dụ: `ja`, `ko`, `fr`, `de`, `es`, `zh-CN`, `pt-BR`) nằm tại:
`packs/antigravity-cli-control/<locale>/`

Gồm đúng **5 tệp** (UTF-8 không BOM):
1. `app-lang.json` — `573` khóa phẳng (`backend: 109`, `ps: 153`, `ui: 254`, `cyber: 57`).
   - Giữ nguyên cấu trúc metadata đầu tệp: `"schema_version": 1`, `"locale": "<locale>"`, `"name": "<Native Name>"`.
2. `ext-lang.json` — `100` khóa trong nhánh `"ext"` + nhánh `"meta"`:
   - `meta.continue_phrase`: cụm từ gửi tự động (ví dụ `"Continue"`, `"Tiếp tục"`, `"続行"`...).
   - `meta.default_slot1_name`: tên tệp Kinh nghiệm mặc định Ô 1 kết thúc bằng `.md`.
   - `meta.known_default_slot1_names`: mảng chứa ít nhất tên mặc định của `vi`, `en-GB`, và chính `default_slot1_name` của `<locale>`.
3. `default-slot-1.md` — bản dịch tệp Kinh nghiệm mặc định Ô 1.
   - **BẮT BUỘC giữ nguyên:** tên công cụ MCP (`agy_plan`, `agy_run`, `agy_sessions_list`, `agy_usage`), từ khóa `@Antigravity CLI Control`, ngưỡng số (`180–220`, `30–90s`, `<= 60`, `2` lần) và khung tín hiệu `Auto-Progress: X/N — Continue / Awaiting command / Completed` (hoặc bản địa hóa tương ứng đã hỗ trợ trong `autoContinue.js`).
4. `manifest-meta.json` — `{ "description": "..." }` (tối đa `132` ký tự theo chuẩn Chrome Web Store; engine sẽ chỉ merge đúng trường `description`, giữ nguyên tên bản Cyberpunk & quyền MV3).
5. `pack-manifest.json` — **KHÔNG viết tay**, luôn sinh tự động bằng `packTool.mjs build-manifest`.

## 2. Quy tắc kỹ thuật bất biến (tránh lỗi hàng loạt)

- **Khóa JSON:** `100%` chữ thường `snake_case` (tương thích `ConvertFrom-Json` không phân biệt hoa/thường của Windows PowerShell 5.1).
- **Biến nội suy `{var}`:** Giữ nguyên **100% tên biến** trong ngoặc nhọn (ví dụ `{count}`, `{email}`, `{step}`, `{total}`, `{id}`, `{root}`, `{dir}`), tuyệt đối không dịch tên biến.
- **Độ dài chuỗi:** Giữ tương đương bản `en-GB` để không tràn nút WinForms (`install.ps1`, `ext-wizard.ps1`) hoặc Popup Extension (`320px`).
- **Đăng ký ngôn ngữ trên UI:** Khai báo `{ code, name, native, region }` theo thứ tự A–Z theo `code` trong `app/public/languages.js` -> `LANGUAGES`.

## 3. Quy trình 3 bước thêm 1 hoặc nhiều ngôn ngữ mới

1. Tạo thư mục `packs/antigravity-cli-control/<locale>/` và sinh đủ `4` tệp nguồn (`app-lang.json`, `ext-lang.json`, `default-slot-1.md`, `manifest-meta.json`) bằng cách dịch chuẩn từ gốc `packs/antigravity-cli-control/en-GB/`.
2. Sinh mã băm `SHA-256` & `pack-manifest.json`:
   ```bash
   node app/scripts/packTool.mjs build-manifest <locale>
   ```
   *(Hoặc `--all` để sinh lại toàn bộ.)*
3. Chạy bộ kiểm định tự động (bắt buộc đạt `0` lỗi trước khi phát hành):
   ```bash
   node app/scripts/packTool.mjs verify --all
   ```
   Bộ kiểm định tự động kiểm tra: đủ `5/5` tệp, khớp `100%` `SHA-256` & `bytes`, khớp `100%` `573 + 100` khóa so với `en-GB`, khớp `100%` biến `{...}`, không chuỗi rỗng, hợp lệ `meta` & `default-slot-1.md`, `description <= 132` ký tự, và đã đăng ký trong `app/public/languages.js`.

## 4. Lưu ý đồng bộ `autoContinue.js` khi mở rộng ngôn ngữ tự gửi

- Hiện tại `extension/autoContinue.js` nhận song song mốc Việt (`Tiến độ tự động: ... — Tiếp tục|Chờ lệnh|Hoàn thành`) và Anh (`Auto-Progress: ... — Continue|Awaiting command|Awaiting input|Completed`).
- Khi dịch `default-slot-1.md` sang các ngôn ngữ mới, giữ dòng tín hiệu cuối theo chuẩn quốc tế `Auto-Progress: X/N — Continue | Awaiting command | Completed` và `meta.continue_phrase = "Continue"` (hoặc mở rộng regex trong `autoContinue.js` nếu muốn dùng cụm bản địa).
