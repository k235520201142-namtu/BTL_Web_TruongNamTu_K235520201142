const checkBtn = document.getElementById("check-api-btn");
const summaryEl = document.getElementById("checker-summary");
const jsonEl = document.getElementById("checker-json");

async function testApiFromWeb2() {
  summaryEl.textContent = "Đang gửi yêu cầu GET /api/sinhvien tới Node-RED...";
  try {
    const res = await fetch("/api/sinhvien", {
      method: "GET",
      headers: { Accept: "application/json" }
    });
    if (!res.ok) {
      throw new Error("HTTP " + res.status);
    }
    const data = await res.json();
    jsonEl.textContent = JSON.stringify(data, null, 2);

    const tk = data.thong_ke || {};
    summaryEl.textContent =
      "Kết nối thành công! API trả về " +
      (tk.tong_so ?? 0) +
      " sinh viên, điểm trung bình " +
      Number(tk.diem_trung_binh ?? 0).toFixed(2) +
      ", tổng quỹ học bổng " +
      Number(tk.tong_hoc_bong ?? 0).toLocaleString("vi-VN") +
      " VNĐ.";
  } catch (err) {
    summaryEl.textContent = "Không thể kết nối API: " + err.message;
    jsonEl.textContent = JSON.stringify({ ok: 0, error: err.message }, null, 2);
  }
}

checkBtn.addEventListener("click", testApiFromWeb2);
document.addEventListener("DOMContentLoaded", testApiFromWeb2);
