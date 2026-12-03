-- Cơ sở dữ liệu minh họa cho Bài tập lớn: Phát triển ứng dụng trên nền web
-- Sinh viên: Trương Nam Tú | MSSV: K235520201142 | Lớp: K59KMT

CREATE DATABASE IF NOT EXISTS btl_web_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE btl_web_db;

CREATE TABLE IF NOT EXISTS sinh_vien (
  id INT AUTO_INCREMENT PRIMARY KEY,
  mssv VARCHAR(20) NOT NULL UNIQUE,
  ho_ten VARCHAR(100) NOT NULL,
  lop VARCHAR(30) NOT NULL,
  diem_qt DECIMAL(4,2) NOT NULL DEFAULT 0.00,
  diem_thi DECIMAL(4,2) NOT NULL DEFAULT 0.00,
  diem_tk DECIMAL(4,2) GENERATED ALWAYS AS (ROUND(diem_qt * 0.3 + diem_thi * 0.7, 2)) STORED,
  hoc_bong_vnd INT NOT NULL DEFAULT 0,
  ngay_tao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO sinh_vien (mssv, ho_ten, lop, diem_qt, diem_thi, hoc_bong_vnd) VALUES
  ('K235520201142', 'Trương Nam Tú', 'K59KMT', 9.50, 9.20, 2500000),
  ('K235520201101', 'Nguyễn Minh Anh', 'K59KMT', 8.50, 8.80, 1500000),
  ('K235520201108', 'Trần Quốc Bảo', 'K59KMT', 7.80, 7.50, 500000),
  ('K235520201115', 'Lê Thu Hà', 'K59KMT', 9.00, 9.40, 2500000),
  ('K235520201124', 'Phạm Hoàng Long', 'K59KMT', 6.50, 6.80, 0),
  ('K235520201133', 'Vũ Thị Mai', 'K59KMT', 8.20, 8.00, 1500000)
ON DUPLICATE KEY UPDATE ho_ten = VALUES(ho_ten);
