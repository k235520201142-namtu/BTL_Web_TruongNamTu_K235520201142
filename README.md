# BÀI TẬP LỚN HỌC PHẦN: PHÁT TRIỂN ỨNG DỤNG TRÊN NỀN WEB

## Thông tin sinh viên thực hiện

| Hạng mục | Thông tin |
| :--- | :--- |
| **Họ và tên** | **Trương Nam Tú** |
| **Mã sinh viên** | **K235520201142** |
| **Lớp** | **K59KMT** |
| **Tên học phần** | **Phát triển ứng dụng trên nền web** |
| **Tên miền triển khai** | `https://web1.truongnamtu.id.vn` & `https://web2.truongnamtu.id.vn` |
| **Thư mục dự án** | `BTL_Web_TruongNamTu_K235520201142` |

---

## Mục lục
1. [Cấu trúc thư mục dự án](#1-cấu-trúc-thư-mục-dự-án)
2. [Bài tập 1: Xây dựng hạ tầng máy chủ và triển khai đa tên miền (Multi-domain Hosting)](#2-bài-tập-1-xây-dựng-hạ-tầng-máy-chủ-và-triển-khai-đa-tên-miền-multi-domain-hosting)
3. [Bài tập 2: Xây dựng và tích hợp dịch vụ API](#3-bài-tập-2-xây-dựng-và-tích-hợp-dịch-vụ-api)
4. [Hướng dẫn hoàn thiện ảnh minh chứng, đẩy GitHub và xuất PDF nộp bài](#4-hướng-dẫn-hoàn-thiện-ảnh-minh-chứng-đẩy-github-và-xuất-pdf-nộp-bài)

---

## 1. Cấu trúc thư mục dự án

```text
BTL_Web_TruongNamTu_K235520201142/
├── .env.example              # Mẫu biến môi trường (không chứa secret thật)
├── .gitignore                # Chặn đẩy .env và dữ liệu runtime lên GitHub
├── docker-compose.yml        # Điều phối 5 microservices
├── db/
│   └── init.sql              # Khởi tạo database & bảng sinh_vien cho MariaDB
├── nginx/
│   └── nginx.conf            # Cấu hình Virtual Host (2 tên miền) + Reverse Proxy
├── nodered_data/
│   └── flows.json            # Flow RESTful API của Node-RED
├── websites/
│   ├── web1/                 # Mã nguồn Website 1 (web1.truongnamtu.id.vn)
│   │   ├── index.html
│   │   ├── style.css
│   │   └── app.js
│   └── web2/                 # Mã nguồn Website 2 (web2.truongnamtu.id.vn)
│       ├── index.html
│       ├── style.css
│       └── app.js
├── images/                   # Chứa ảnh chụp màn hình full-screen minh chứng
└── README.md                 # Báo cáo chi tiết bài tập lớn
```

---

## 2. Bài tập 1: Xây dựng hạ tầng máy chủ và triển khai đa tên miền (Multi-domain Hosting)

### 2.1. Thiết lập môi trường hệ điều hành Linux & Docker
Môi trường triển khai sử dụng **Linux (Ubuntu trên WSL2 / Máy ảo VirtualBox / VMware)**, sau đó cài đặt **Docker Engine** và **Docker Compose plugin**.

Các lệnh cài đặt và kiểm tra trên Ubuntu:

```bash
# Cập nhật gói hệ thống và cài đặt Docker
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Thêm user hiện tại vào nhóm docker để không cần sudo mỗi lần chạy
sudo usermod -aG docker $USER

# Kiểm tra phiên bản Docker và Docker Compose
docker --version
docker compose version
```

> **Hình 1:** Môi trường Ubuntu WSL2 đã cài đặt hoàn chỉnh Docker và Docker Compose.
>
> ![Cài đặt Docker và Docker Compose](images/01-docker-version.png)

---

### 2.2. Triển khai hệ thống dịch vụ (Microservices) với `docker-compose.yml`

Hệ thống khởi chạy đồng thời **05 dịch vụ** trên mạng bridge nội bộ `btl_network`:
1. `nginx`: Web Server phục vụ 2 website tĩnh và làm Reverse Proxy.
2. `nodered`: Nền tảng Low-code xây dựng Backend RESTful API ở cổng `1880`.
3. `mariadb`: Hệ quản trị cơ sở dữ liệu quan hệ lưu trữ dữ liệu sinh viên.
4. `phpmyadmin`: Giao diện web quản trị MariaDB ở cổng `8080`.
5. `cloudflared`: Kết nối ra Cloudflare Zero Trust Tunnel để xuất bản tên miền thật qua HTTPS.

Tệp cấu hình `docker-compose.yml`:

```yaml
name: btl_web_truongnamtu_k235520201142

services:
  nginx:
    image: nginx:alpine
    container_name: btl_nginx_k235520201142
    restart: unless-stopped
    ports:
      - "80:80"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/conf.d/default.conf:ro
      - ./websites/web1:/usr/share/nginx/html/web1:ro
      - ./websites/web2:/usr/share/nginx/html/web2:ro
    depends_on:
      - nodered
    networks:
      - btl_network

  nodered:
    image: nodered/node-red:latest
    container_name: btl_nodered_k235520201142
    restart: unless-stopped
    ports:
      - "1880:1880"
    environment:
      - TZ=Asia/Ho_Chi_Minh
    volumes:
      - ./nodered_data:/data
    networks:
      - btl_network

  mariadb:
    image: mariadb:10.11
    container_name: btl_mariadb_k235520201142
    restart: unless-stopped
    environment:
      - MYSQL_ROOT_PASSWORD=${MYSQL_ROOT_PASSWORD}
      - MYSQL_DATABASE=${MYSQL_DATABASE}
      - MYSQL_USER=${MYSQL_USER}
      - MYSQL_PASSWORD=${MYSQL_PASSWORD}
      - TZ=Asia/Ho_Chi_Minh
    volumes:
      - mariadb_data:/var/lib/mysql
      - ./db/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
    networks:
      - btl_network

  phpmyadmin:
    image: phpmyadmin:latest
    container_name: btl_phpmyadmin_k235520201142
    restart: unless-stopped
    ports:
      - "8080:80"
    environment:
      - PMA_HOST=mariadb
      - PMA_PORT=3306
      - TZ=Asia/Ho_Chi_Minh
    depends_on:
      - mariadb
    networks:
      - btl_network

  cloudflared:
    image: cloudflare/cloudflared:latest
    container_name: btl_cloudflared_k235520201142
    restart: unless-stopped
    command: tunnel --no-autoupdate run
    environment:
      - TUNNEL_TOKEN=${CLOUDFLARE_TUNNEL_TOKEN}
    depends_on:
      - nginx
    networks:
      - btl_network

volumes:
  mariadb_data:

networks:
  btl_network:
    driver: bridge
```

Khởi chạy toàn bộ 5 container:

```bash
# Cấp quyền ghi cho thư mục dữ liệu Node-RED (tránh lỗi quyền trên Linux)
chmod -R 777 nodered_data

# Khởi chạy hệ thống ở chế độ nền
docker compose up -d

# Kiểm tra trạng thái 5 container
docker compose ps
```

> **Hình 2:** Kết quả lệnh `docker compose ps` cho thấy cả 5 container đang hoạt động ổn định.
>
> ![Trạng thái 5 container Docker Compose](images/02-docker-compose-ps.png)

> **Hình 3:** Giao diện phpMyAdmin quản trị cơ sở dữ liệu MariaDB (`btl_web_db`, bảng `sinh_vien`).
>
> ![Quản trị MariaDB trên phpMyAdmin](images/03-phpmyadmin.png)

---

### 2.3. Cấu hình Nginx Virtual Host cho 02 tên miền phụ

Tệp `nginx/nginx.conf` cấu hình 02 khối `server` độc lập tương ứng với `web1.truongnamtu.id.vn` và `web2.truongnamtu.id.vn`:

```nginx
# Virtual Host 1: web1.truongnamtu.id.vn
server {
    listen 80 default_server;
    server_name web1.truongnamtu.id.vn localhost;

    root /usr/share/nginx/html/web1;
    index index.html;
    charset utf-8;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://nodered:1880/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Virtual Host 2: web2.truongnamtu.id.vn
server {
    listen 80;
    server_name web2.truongnamtu.id.vn;

    root /usr/share/nginx/html/web2;
    index index.html;
    charset utf-8;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://nodered:1880/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 2.4. Định tuyến tên miền thật qua Cloudflare Tunnel
Trên **Cloudflare Dashboard** (`Networking` -> `Tunnels`):
1. Tạo Tunnel mới (`btl-web-k235520201142`), lấy `CLOUDFLARE_TUNNEL_TOKEN` dán vào tệp `.env`.
2. Trong tab **Routes** (`Add a published application`), tạo 2 bản ghi định tuyến về service `http://nginx:80` (tên service trong mạng Docker `btl_network`):
   - Subdomain `web1` + Domain `truongnamtu.id.vn` -> Service URL: `http://nginx:80`
   - Subdomain `web2` + Domain `truongnamtu.id.vn` -> Service URL: `http://nginx:80`

> **Hình 4:** Cấu hình định tuyến 02 tên miền phụ trên Cloudflare Tunnel trỏ về `http://nginx:80`.
>
> ![Cấu hình Cloudflare Tunnel](images/04-cloudflare-tunnel.png)

> **Hình 5:** Website 1 vận hành thực tế qua tên miền `https://web1.truongnamtu.id.vn`.
>
> ![Website 1 trên tên miền thật](images/05-web1-domain.png)

> **Hình 6:** Website 2 vận hành thực tế qua tên miền `https://web2.truongnamtu.id.vn`.
>
> ![Website 2 trên tên miền thật](images/06-web2-domain.png)

### 2.5. Tổng kết và bài học kinh nghiệm (Bài tập 1)
- **Lỗi kỹ thuật gặp phải và cách khắc phục:**
  1. *Lỗi `502 Bad Gateway` khi truy cập qua Cloudflare Tunnel:* Do cấu hình URL đích trên Cloudflare thành `localhost:80` thay vì `nginx:80`. Trong container `cloudflared`, `localhost` trỏ vào chính container `cloudflared` chứ không phải container `nginx`. Cách khắc phục là đặt URL là `http://nginx:80` để giao tiếp qua DNS nội bộ của mạng Docker `btl_network`.
  2. *Lỗi xung đột cổng `80` trên máy chủ:* Nếu máy chủ đã có Apache/Nginx host chạy sẵn, container `nginx` không bind được cổng `80`. Cần dừng dịch vụ web mặc định trên máy chủ (`sudo systemctl stop apache2` / `nginx`) trước khi chạy `docker compose up -d`.
  3. *Lỗi lộ bí mật khi đưa code lên GitHub Public:* Không được ghi trực tiếp `CLOUDFLARE_TUNNEL_TOKEN` và mật khẩu DB vào `docker-compose.yml`. Giải pháp là tách sang tệp `.env` và đưa `.env` vào `.gitignore`, chỉ giữ tệp `.env.example` làm mẫu.
- **Kiến thức rút ra:** Hiểu rõ cơ chế phân giải tên miền nội bộ giữa các container trong cùng Docker network, cách cấu hình Virtual Host dựa trên `Host` header trong Nginx và cách xuất bản dịch vụ nội bộ an toàn qua Cloudflare Tunnel mà không cần mở port modem/NAT.

---

## 3. Bài tập 2: Xây dựng và tích hợp dịch vụ API

### 3.1. Phát triển Backend RESTful API bằng Node-RED
Backend sử dụng Node-RED (`nodered_data/flows.json`) kết hợp các node **`http in`**, **`function`** và **`http response`** để cung cấp 2 endpoint:

1. **`GET /api/sinhvien`**:
   - Nhận tham số truy vấn (`search`, `min_score`, `sort`).
   - Thực hiện thuật toán:
     - Tính điểm tổng kết theo trọng số: `diem_tk = 0.3 * diem_qt + 0.7 * diem_thi`.
     - Xếp loại học lực (`Xuất sắc`, `Giỏi`, `Khá`, `Trung bình`, ...) và quy đổi mức học bổng (`money`).
     - Lọc theo từ khóa tên/MSSV và ngưỡng điểm tối thiểu, sắp xếp tăng/giảm dần.
     - Thống kê tổng số sinh viên, điểm trung bình, điểm cao nhất và tổng quỹ học bổng.
   - Trả về JSON chuẩn:
     ```json
     {
       "ok": 1,
       "msg": "thành công",
       "sinh_vien_thuc_hien": {
         "ho_ten": "Trương Nam Tú",
         "mssv": "K235520201142",
         "lop": "K59KMT",
         "hoc_phan": "Phát triển ứng dụng trên nền web"
       },
       "thong_ke": {
         "tong_so": 6,
         "diem_trung_binh": 8.21,
         "diem_cao_nhat": 9.29,
         "tong_hoc_bong": 8500000
       },
       "dssv": [...]
     }
     ```

2. **`POST /api/tinh-diem`**:
   - Kiểm tra dữ liệu đầu vào (`0 <= diem_qt, diem_thi <= 10`), trả mã `400` nếu sai định dạng.
   - Tính điểm tổng kết, quy đổi điểm chữ (`A+`, `A`, `B+`, `B`, `C`, `D`, `F`), xếp loại, tính mức học bổng và lưu bổ sung vào bộ nhớ phiên của flow.

> **Hình 7:** Luồng xử lý RESTful API trên Node-RED (`http in`, `function`, `http response`).
>
> ![Flow API trên Node-RED](images/07-nodered-flow.png)

> **Hình 8:** Kết quả phản hồi JSON từ API khi truy cập trực tiếp `https://web1.truongnamtu.id.vn/api/sinhvien`.
>
> ![Kết quả JSON từ API qua tên miền thật](images/08-api-json-browser.png)

---

### 3.2. Định tuyến API qua Reverse Proxy (Nginx)
Trong `nginx/nginx.conf`, mọi yêu cầu có tiền tố `/api/` trên `https://web1.truongnamtu.id.vn` và `https://web2.truongnamtu.id.vn` đều được chuyển tiếp nội bộ về `http://nodered:1880/api/`:
- Nhờ dùng **cùng tên miền gốc (Same-Origin)** qua đường dẫn tương đối `/api/sinhvien`, trình duyệt gửi yêu cầu trên HTTPS mà **không phát sinh lỗi Mixed Content** (gọi `http://` từ trang `https://`) và **không bị chặn CORS**.
- Ngoài ra, Nginx bổ sung sẵn các header `Access-Control-Allow-Origin` và xử lý `OPTIONS` preflight trong trường hợp hai subdomain gọi chéo API của nhau.

### 3.3. Tích hợp Frontend bằng HTML và JavaScript (`fetch` API)
Trong tệp `websites/web1/index.html`, giao diện hiển thị đầy đủ thông tin sinh viên thực hiện, bộ lọc tìm kiếm, bảng kết quả và biểu mẫu gửi dữ liệu:

```html
<section class="student-banner card">
  <h2>Sinh viên thực hiện: Trương Nam Tú</h2>
  <div class="meta-grid">
    <div><span>Mã sinh viên:</span> <strong>K235520201142</strong></div>
    <div><span>Lớp:</span> <strong>K59KMT</strong></div>
    <div><span>Học phần:</span> <strong>Phát triển ứng dụng trên nền web</strong></div>
  </div>
</section>
```

Trong tệp `websites/web1/app.js`, hàm `loadStudents()` sử dụng `fetch('/api/sinhvien?...')` để lấy dữ liệu JSON từ Node-RED và cập nhật DOM (thẻ thống kê, bảng danh sách sinh viên và khung xem JSON thô). Form tính điểm gửi yêu cầu `POST` tới `/api/tinh-diem` bằng `fetch`:

```javascript
const response = await fetch("/api/sinhvien?" + params.toString(), {
  method: "GET",
  headers: { Accept: "application/json" }
});
const data = await response.json();
```

> **Hình 9:** Giao diện Website 1 sau khi gửi yêu cầu `POST /api/tinh-diem`, hiển thị dữ liệu mới cập nhật và JSON phản hồi.
>
> ![Giao diện Web 1 tích hợp dữ liệu API](images/09-web1-api-ui.png)

### 3.4. Tổng kết và bài học kinh nghiệm (Bài tập 2)
- **Lỗi kỹ thuật gặp phải và cách khắc phục:**
  1. *Lỗi Mixed Content khi gọi API từ web HTTPS:* Nếu Frontend gọi thẳng `http://localhost:1880/api/sinhvien` hoặc `http://IP:1880/...` khi trang đang mở ở `https://web1.truongnamtu.id.vn`, trình duyệt sẽ chặn ngay lập tức. Giải pháp là định tuyến `/api/` qua Nginx Reverse Proxy và gọi bằng đường dẫn tương đối `/api/sinhvien`.
  2. *Lỗi CORS khi Frontend và API khác origin:* Khi gọi API từ tên miền khác nếu thiếu header `Access-Control-Allow-Origin`, trình duyệt sẽ báo lỗi CORS. Khắc phục bằng cách cấu hình đồng nhất cùng origin qua Reverse Proxy và khai báo CORS header hợp lệ trong Nginx.
  3. *Lỗi `404` hoặc mất đường dẫn khi cấu hình `proxy_pass`:* Cần khớp phần đuôi đường dẫn giữa `location /api/` và `proxy_pass http://nodered:1880/api/;` để Node-RED nhận đúng route `/api/sinhvien`.
  4. *Lỗi node `http response` không trả đúng `statusCode` `400` khi dữ liệu sai:* Cần để trống trường `Status Code` trong cấu hình node `http response` của Node-RED để node đọc giá trị `msg.statusCode` được gán động từ node `function`.
- **Kiến thức rút ra:** Nắm vững mô hình tách biệt Frontend – Reverse Proxy – Backend API – Database trong kiến trúc Microservices, biết cách xử lý an toàn bảo mật trình duyệt (CORS, Mixed Content) và thiết kế RESTful API chuẩn JSON.

---

## 4. Hướng dẫn hoàn thiện ảnh minh chứng, đẩy GitHub và xuất PDF nộp bài

1. **Chụp ảnh minh chứng thực tế:** Chụp toàn bộ màn hình (Full-screen, rõ thanh URL + Taskbar ngày giờ) lưu vào thư mục `images/` với đúng tên tệp `01-docker-version.png` đến `09-web1-api-ui.png`.
2. **Đẩy mã nguồn lên GitHub (Public):**
   ```bash
   git init
   git add .
   git commit -m "Hoan thanh BTL Lap trinh Web - Truong Nam Tu - K235520201142"
   git branch -M main
   git remote add origin https://github.com/<username>/BTL_Web_TruongNamTu_K235520201142.git
   git push -u origin main
   ```
   *(Kiểm tra lại trên GitHub chắc chắn không có tệp `.env` chứa token thật).*
3. **Xuất báo cáo sang PDF:** Mở `README.md` bằng VS Code (extension *Markdown PDF*) hoặc trình duyệt/Typora để xuất ra `BaoCao_BTL_TruongNamTu_K235520201142.pdf`, in đóng quyển bìa xanh ghi rõ **BÀI TẬP LỚN**, trang 1 đầy đủ thông tin cá nhân, nộp trước **9h00 ngày 4/12/2026 tại phòng 410TN**.
