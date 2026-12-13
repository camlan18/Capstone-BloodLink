# Hướng Dẫn Deploy & Chạy Hệ Thống BloodLink Bằng Docker (Local)

Tài liệu này hướng dẫn thành viên nhóm **SEP490_24_BloodLink** chạy toàn bộ hệ thống **BloodLink** (SQL Server 2022 + Backend NestJS + Frontend Next.js) trên máy cá nhân chỉ với **Docker Desktop**, không cần cài SQL Server hay Node.js thủ công trên máy host.

---

## 1. Kiến trúc Docker Compose

File [`docker-compose.yml`](./docker-compose.yml) khởi tạo 4 service theo đúng thứ tự phụ thuộc:

| Service | Container | Image / Build | Cổng (Host : Container) | Vai trò |
| :--- | :--- | :--- | :---: | :--- |
| `mssql` | `bloodlink-mssql` | `mcr.microsoft.com/mssql/server:2022-latest` | `1433:1433` | Cơ sở dữ liệu Microsoft SQL Server 2022 (`volume: mssql_data`) |
| `db-init` | `bloodlink-db-init` | `mcr.microsoft.com/mssql/server:2022-latest` | — | Tự động tạo database `BloodDonationDB` nếu chưa tồn tại |
| `backend` | `bloodlink-backend` | Build từ [`backend/Dockerfile`](./backend/Dockerfile) | `3000:3000` | Chạy `prisma db push`, tự động `npm run seed` ở lần đầu DB rỗng, sau đó khởi động NestJS API |
| `frontend` | `bloodlink-frontend` | Build từ [`frontend/Dockerfile`](./frontend/Dockerfile) | `3001:3001` | Chạy Next.js production server kết nối `http://localhost:3000/api/v1` |

---

## 2. Yêu cầu trước khi chạy

1. **Docker Desktop** (đã bật và đang chạy):
   - **Windows 10/11:** Bật WSL 2 backend khi cài Docker Desktop.
   - **macOS Apple Silicon (M1/M2/M3/M4):** Trong Docker Desktop → **Settings → General**, bật **Use Rosetta for x86_64/amd64 emulation on Apple Silicon** (để chạy image `mssql` `linux/amd64`).
2. **RAM trống khuyến nghị:** tối thiểu **4 GB** cho Docker Desktop (SQL Server cần ~2 GB).
3. **Cổng máy cá nhân đang trống:** `1433` (SQL Server), `3000` (Backend API), `3001` (Frontend Web). Nếu đang bật SQL Server / Backend / Frontend local trên máy, hãy tắt trước để tránh trùng cổng.
4. **Kết nối Internet ở lần build đầu tiên:** Dùng để tải Docker images và cài đặt `npm ci` (font `Roboto` đã được đóng gói offline ngay trong mã nguồn frontend).

---

## 3. Các bước Pull & Chạy hệ thống (3 bước)

### Bước 1: Pull code mới nhất từ Git

```bash
git pull origin main
```

### Bước 2: Tạo file `.env` cấu hình (tùy chọn)

File `docker-compose.yml` đã gắn sẵn giá trị mặc định an toàn để chạy demo local ngay lập tức mà **không bắt buộc tạo `.env`**.

Nếu muốn tùy chỉnh mật khẩu SQL Server, đổi port, hoặc test **gửi email OTP (Gmail SMTP)** và **upload ảnh (Cloudinary)**, hãy tạo `.env` từ file mẫu:

- **macOS / Linux (Bash/Zsh):**
  ```bash
  cp .env.docker.example .env
  ```
- **Windows (Command Prompt):**
  ```cmd
  copy .env.docker.example .env
  ```
- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.docker.example .env
  ```

Sau đó mở `.env` (file này đã nằm trong `.gitignore`, không bị commit lên Git) và điền các biến nếu cần:
- `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_NAME`: tài khoản Gmail + App Password dùng gửi OTP đăng ký / đổi mật khẩu.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: thông tin Cloudinary dùng upload avatar, ảnh bài viết, con dấu.

### Bước 3: Build và khởi chạy toàn bộ container

Mở terminal tại thư mục gốc `Capstone-BloodLink` (nơi chứa `docker-compose.yml`) và chạy:

```bash
docker compose up -d --build
```

Lần đầu build thường mất khoảng **3–6 phút** (tải image SQL Server, cài packages và build Next.js/NestJS). Các lần bật lại sau chỉ mất vài giây.

Theo dõi tiến trình khởi tạo database và backend bằng lệnh:

```bash
docker compose logs -f backend
```

Khi thấy dòng log tương tự bên dưới là hệ thống đã sẵn sàng:

```text
[BloodLink Backend] Starting NestJS API server on port 3000...
```

Kiểm tra trạng thái tất cả container:

```bash
docker compose ps
```

---

## 4. Truy cập & Kiểm thử sau khi chạy

| Thành phần | Địa chỉ truy cập | Ghi chú |
| :--- | :--- | :--- |
| **Giao diện Web (Tiếng Việt)** | `http://localhost:3001/vi` | Giao diện chính cho Donor / Staff / Hospital Staff / Admin |
| **Giao diện Web (Tiếng Anh)** | `http://localhost:3001/en` | Phiên bản tiếng Anh |
| **Swagger API Docs** | `http://localhost:3000/api/docs` | Kiểm thử trực tiếp REST API |
| **Backend Health-Check** | `http://localhost:3000/` | Trả về `Welcome to HienMau Donation Platform!` |

### Tài khoản mẫu đã tự động seed (mật khẩu chung: `123456`)

Ở lần chạy đầu tiên (khi bảng `users` chưa có dữ liệu), `backend/docker-entrypoint.sh` tự động chạy `npx prisma db push` và `npm run seed`. Các lần restart sau sẽ **giữ nguyên dữ liệu** (không seed đè).

| Email | Vai trò | Phạm vi |
| :--- | :--- | :--- |
| `admin@hienmau.vn` | `ADMIN` | Toàn hệ thống |
| `staff@hienmau.vn` | `STAFF` | Điều phối hiến máu, lịch, kho, chuyển máu |
| `hospital@choray.vn` | `HOSPITAL_STAFF` | Bệnh viện Chợ Rẫy |
| `hospital@cantho.vn` | `HOSPITAL_STAFF` | BV Huyết học – Truyền máu Cần Thơ |
| `mod@hienmau.vn` | `MODERATOR` | Kiểm duyệt bài viết & tài liệu giáo dục |
| `nguyenvana@gmail.com` | `USER` (Donor) | Người hiến máu mẫu |

---

## 5. Các lệnh Docker thường dùng hàng ngày

| Mục đích | Lệnh |
| :--- | :--- |
| Dừng hệ thống (vẫn giữ nguyên dữ liệu DB) | `docker compose down` |
| Bật lại hệ thống đã build sẵn (không cần `--build`) | `docker compose up -d` |
| Xem log realtime toàn bộ / từng service | `docker compose logs -f` hoặc `docker compose logs -f backend` |
| Build lại sau khi `git pull` có thay đổi code | `docker compose up -d --build` |
| Reset & nạp lại dữ liệu mẫu ban đầu | `docker compose exec backend npm run seed` |
| Xóa sạch toàn bộ container **và dữ liệu DB** để làm mới hoàn toàn | `docker compose down -v && docker compose up -d --build` |

---

## 6. Xử lý sự cố thường gặp

1. **Lỗi trùng cổng (`Bind for 0.0.0.0:1433 / 3000 / 3001 failed: port is already allocated`):**
   - Tắt SQL Server local hoặc terminal đang chạy `npm run dev` trên cổng `3000`/`3001`, hoặc đổi `MSSQL_PORT`, `BACKEND_PORT`, `FRONTEND_PORT` trong `.env`.
   - *Lưu ý:* Nếu đổi `BACKEND_PORT` (ví dụ sang `4000`), cần đồng bộ `NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1` trong `.env` và chạy `docker compose up -d --build frontend` để Next.js nhúng lại URL mới vào bundle client.
2. **SQL Server (`bloodlink-mssql`) thoát sớm hoặc báo không đủ RAM:**
   - Mở Docker Desktop → **Settings → Resources** tăng Memory lên tối thiểu **4 GB**, rồi chạy lại `docker compose up -d`.
3. **Frontend gọi API bị lỗi `CORS` hoặc `Network Error`:**
   - Đảm bảo mở web đúng bằng `http://localhost:3001` (khớp với `FRONTEND_URL=http://localhost:3001` trong backend), và `NEXT_PUBLIC_API_URL` là `http://localhost:3000/api/v1` (URL mà trình duyệt trên máy bạn gọi tới được, không dùng tên container `backend:3000`).
4. **Sửa code rồi nhưng container không nhận thay đổi:**
   - Docker image đóng gói bản build tại thời điểm `--build`, nên sau khi pull hoặc sửa code cần chạy lại `docker compose up -d --build`.
