// Tích hợp Frontend với Backend API Node-RED thông qua Nginx Reverse Proxy (/api/*)
// Sử dụng đường dẫn tương đối cùng origin để không gặp lỗi CORS hoặc Mixed Content.

const tbody = document.getElementById("student-tbody");
const apiStatus = document.getElementById("api-status");
const rawJsonEl = document.getElementById("raw-json");

const statCount = document.getElementById("stat-count");
const statAvg = document.getElementById("stat-avg");
const statMax = document.getElementById("stat-max");
const statMoney = document.getElementById("stat-money");

const filterForm = document.getElementById("filter-form");
const searchInput = document.getElementById("search-input");
const minScoreInput = document.getElementById("min-score-input");
const sortSelect = document.getElementById("sort-select");
const resetBtn = document.getElementById("reset-btn");

const calcForm = document.getElementById("calc-form");
const calcResult = document.getElementById("calc-result");
const copyJsonBtn = document.getElementById("copy-json-btn");

function formatMoney(vnd) {
  return Number(vnd || 0).toLocaleString("vi-VN") + " đ";
}

function getRankClass(rank) {
  if (rank === "Xuất sắc") return "rank-xs";
  if (rank === "Giỏi") return "rank-gioi";
  if (rank === "Khá") return "rank-kha";
  return "rank-tb";
}

function setStatus(ok, text) {
  apiStatus.textContent = text;
  apiStatus.className = "status-badge " + (ok ? "status-ok" : "status-err");
}

function renderTable(list) {
  tbody.innerHTML = "";
  if (!list || list.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.className = "center muted";
    td.textContent = "Không có sinh viên nào phù hợp với điều kiện lọc.";
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  list.forEach((sv) => {
    const tr = document.createElement("tr");

    const cells = [
      sv.mssv,
      sv.name,
      sv.lop,
      Number(sv.diem_qt).toFixed(1),
      Number(sv.diem_thi).toFixed(1),
      Number(sv.diem_tk).toFixed(2)
    ];

    cells.forEach((val, idx) => {
      const td = document.createElement("td");
      td.textContent = val;
      if (idx === 1 || idx === 5) td.style.fontWeight = "600";
      tr.appendChild(td);
    });

    const tdRank = document.createElement("td");
    const pill = document.createElement("span");
    pill.className = "rank-pill " + getRankClass(sv.xep_loai);
    pill.textContent = sv.xep_loai;
    tdRank.appendChild(pill);
    tr.appendChild(tdRank);

    const tdMoney = document.createElement("td");
    tdMoney.textContent = formatMoney(sv.money);
    tr.appendChild(tdMoney);

    tbody.appendChild(tr);
  });
}

async function loadStudents() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
  if (minScoreInput.value !== "") params.set("min_score", minScoreInput.value);
  params.set("sort", sortSelect.value);

  const url = "/api/sinhvien?" + params.toString();

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" }
    });

    if (!response.ok) {
      throw new Error("HTTP " + response.status);
    }

    const data = await response.json();
    rawJsonEl.textContent = JSON.stringify(data, null, 2);

    if (data.ok === 1) {
      setStatus(true, "API Hoạt động (200 OK)");
      const tk = data.thong_ke || {};
      statCount.textContent = tk.tong_so ?? 0;
      statAvg.textContent = Number(tk.diem_trung_binh ?? 0).toFixed(2);
      statMax.textContent = Number(tk.diem_cao_nhat ?? 0).toFixed(2);
      statMoney.textContent = formatMoney(tk.tong_hoc_bong ?? 0);
      renderTable(data.dssv || []);
    } else {
      setStatus(false, "API trả về lỗi");
    }
  } catch (err) {
    setStatus(false, "Lỗi kết nối API");
    rawJsonEl.textContent = JSON.stringify({ ok: 0, error: err.message }, null, 2);
    tbody.innerHTML = "";
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.className = "center muted";
    td.textContent = "Không thể kết nối tới /api/sinhvien (" + err.message + ")";
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
}

filterForm.addEventListener("submit", (e) => {
  e.preventDefault();
  loadStudents();
});

resetBtn.addEventListener("click", () => {
  searchInput.value = "";
  minScoreInput.value = "";
  sortSelect.value = "desc";
  loadStudents();
});

calcForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    mssv: document.getElementById("input-mssv").value.trim(),
    name: document.getElementById("input-name").value.trim(),
    lop: document.getElementById("input-lop").value.trim(),
    diem_qt: parseFloat(document.getElementById("input-qt").value),
    diem_thi: parseFloat(document.getElementById("input-thi").value),
    save: true
  };

  try {
    const response = await fetch("/api/tinh-diem", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    rawJsonEl.textContent = JSON.stringify(data, null, 2);

    calcResult.classList.remove("hidden", "error");
    if (!response.ok || data.ok !== 1) {
      calcResult.classList.add("error");
      calcResult.textContent = data.msg || "Có lỗi xảy ra khi xử lý dữ liệu.";
      return;
    }

    const kq = data.ket_qua;
    calcResult.textContent =
      "Kết quả cho " +
      kq.name +
      " (" +
      kq.mssv +
      "): Điểm TK = " +
      kq.diem_tk +
      " (" +
      kq.diem_chu +
      " - " +
      kq.xep_loai +
      "), Học bổng = " +
      formatMoney(kq.money) +
      ".";

    await loadStudents();
  } catch (err) {
    calcResult.classList.remove("hidden");
    calcResult.classList.add("error");
    calcResult.textContent = "Lỗi gọi API POST /api/tinh-diem: " + err.message;
  }
});

copyJsonBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(rawJsonEl.textContent);
    copyJsonBtn.textContent = "Đã sao chép!";
    setTimeout(() => {
      copyJsonBtn.textContent = "Sao chép JSON";
    }, 1500);
  } catch (_) {
    copyJsonBtn.textContent = "Không thể sao chép";
  }
});

document.addEventListener("DOMContentLoaded", loadStudents);
