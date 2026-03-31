# Kế hoạch triển khai mã nguồn VieNeu-TTS (Mô hình Server-WebApp)

## Tổng quan
Mã nguồn base: [VieNeu-TTS](https://github.com/pnnbao97/VieNeu-TTS)
**Mô hình Kiến trúc**:
- **Server (nam)**: Đóng vai trò Backend GPU Worker. Chạy `server_api.py` (FastAPI) bảo vệ bằng API-Key.
- **Client (Local)**: Đóng vai trò UI. Sẽ là một **WebApp HTML/TailwindCSS** siêu mượt và tối giản, quản lý trạng thái, hiển thị tiến trình đợi phân tích, và playback âm thanh trên trình duyệt.

---

## Task Breakdown (Các bước thao tác)

1. **Phát triển Backend API (Server nam)**
   - Cài đặt `uv` -> `uv sync`.
   - Viết FastAPI Router: `gen_preset`, `gen_clone`, check API-Key Middleware.
   - Cấu hình CORs cho phép Client Web gọi AJAX vào.

2. **Phát triển Frontend Client WebApp (Thư mục Client Local)**
   - Khởi tạo thư mục chứa `index.html`, `style.css`, `app.js`.
   - Setup giao diện UI/UX Pro Max:
      - Tích hợp **Tailwind CSS**.
      - Màn hình Auth (Điền API Key trước).
      - Dashboard chia Tab: (1. Sinh bằng Giọng mẫu, 2. Sinh bằng Giọng Clone).
      - Chức năng: Upload Audio drag-and-drop cho phần Clone.
      - Chức năng: Loading Spinner khi đợi Server phản hồi.
      - Thành phần Output: Trình phát Audio (Audio Player Custom) hiển thị sau khi hoàn thành kèm nút "Download".

3. **Luồng triển khai Mạng**
   - Chạy `uvicorn server_api:app` trên máy `nam` port 8000.
   - Chạy lệnh SSH kết nối về Client: `ssh -N -L 8000:127.0.0.1:8000 nam`.
   - Mở file `index.html` bất cứ lúc nào trên Client để dùng.

---

## Agent Assignments
- **Orchestrator**: Cập nhật thay đổi luồng và quản trị file.
- **Frontend-Specialist**: Thiết kế chuẩn UI/UX Pro Max, layout Grid, Glassmorphism, Custom Audio Player (Không dùng thẻ mặc định nhàm chán).
- **Backend-Specialist**: Dựng REST API bằng FastAPI, liên kết luồng Pytorch sinh VieNeuTTS, cấu hình stream byte hoặc base64 về Client.
 
---

## Verification Checklist
- [ ] SSH thành công vào `nam` và bật API Server `uvicorn`.
- [ ] Giao diện mở lên thành công không lỗi CSS.
- [ ] API Token hợp lệ -> Cất vào LocalStorage, chuyển màn hình Dashboard.
- [ ] Bấm gen Audio -> Cục loading quay tròn, vô hiệu hoá nút tránh spam.
- [ ] Có file về -> Box "Result" hiện lên kèm thanh nghe Audio Playback và nút Download.
