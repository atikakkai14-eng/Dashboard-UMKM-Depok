/**
 * ==========================================================
 * KONFIGURASI SUMBER DATA GOOGLE SHEETS (CSV)
 * ==========================================================
 * Tempelkan URL CSV hasil "Publish to web" dari Google Sheets Anda di sini.
 * Jika kosong atau koneksi gagal, sistem akan otomatis fallback ke "data-umkm.csv".
 */
const GOOGLE_SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRR191btWSKf6aql0wN3v0k0Se4l8rticqxcPAEhY3Cfgv9BLtyTidGE-PKTYQ_ZxhQwc5eSEPOVQDI/pub?gid=1866514613&single=true&output=csv";
const FALLBACK_CSV_URL = "data-umkm.csv";
const AUTO_REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 menit

// Mapping nama kolom asli (analitik publik, tanpa data pribadi sensitif)
const COLS = {
  jenisUsaha: "7. Jenis Usaha",
  kecamatan: "Kecamatan",
  kelurahan: "Kelurahan",
  omzet2023: "1. Omzet Total Tahun 2023",
  omzet2024: "2. Omzet Total Tahun 2024",
  omzet2025: "3. Omzet Total Tahun 2025",
  omzet2026: "4. Omzet Total Rata-Rata 3 Bulan Terakhir (2026)",
  peningkatanOmzet: "1. Apakah omzet usaha Anda meningkat Setiap Tahun ?",
  tk2023: "1. Jumlah tenaga kerja diluar pemilik usaha Tahun 2023 :",
  tk2024: "2. Jumlah tenaga kerja diluar pemilik usaha Tahun 2024:",
  tk2025: "3. Jumlah tenaga kerja diluar pemilik usaha Tahun 2025:",
  tk2026: "4. Jumlah tenaga kerja diluar pemilik usaha Tahun 2026:",
  modalSebelum: "1. Modal usaha sebelum Pembinaan (Total modal usaha yang digunakan yakni stok, alat, bahan, dll) :",
  modalSaatIni: "1. Modal usaha saat ini (Total modal usaha yang digunakan yakni stok, alat, bahan, dll) :",
  jumlahCabang: "6. Jumlah cabang usaha yang dimiliki (jika ada tuliskan dalam bentuk angka, jika tidak ada tuliskan 0) :",
  aset2022: "4. Jumlah Aset Tahun 2022",
  aset2023: "5. Jumlah Aset Tahun 2023",
  aset2024: "6. Jumlah Aset Tahun 2024",
  aset2025: "7. Jumlah Aset Tahun 2025",
  produkUnggulan: "1. Apakah Menurut Petugas Monev Produk ini termasuk Produk Unggulan ? (Secara Tematik khas Depok, Produksi setiap hari, Omzet minimal 20 Juta Sebulan dan ada penambahan tenaga kerja setiap Tahun)"
};

// Kolom wajib untuk validasi header CSV
const REQUIRED_COLS = [
  COLS.jenisUsaha,
  COLS.kecamatan,
  COLS.kelurahan,
  COLS.omzet2023,
  COLS.omzet2024,
  COLS.omzet2025,
  COLS.omzet2026,
  COLS.peningkatanOmzet,
  COLS.produkUnggulan
];

Chart.register(ChartDataLabels);

let rawData = [];
let charts = {};
let isFetching = false;
let autoRefreshTimer = null;

function getVal(row, key) {
  if (!row || typeof row !== "object") return "";
  if (row[key] !== undefined) return row[key];
  const trimmedKey = key.trim();
  const matchedKey = Object.keys(row).find(k => k.trim() === trimmedKey);
  return matchedKey ? row[matchedKey] : "";
}

/**
 * parseNum(): Membaca angka Rupiah/bilangan dari Excel maupun Google Sheets secara akurat.
 * - Tidak mengubah nilai yang sudah bertipe Number
 * - Mempertahankan nilai 0 sebagai 0
 * - Data kosong / "-" / teks tidak valid mengembalikan null (bukan 0)
 * - Mendukung pemisah ribuan koma maupun titik (Rp 231,432,851,810 | 23.500.000)
 *   serta desimal 2 digit di akhir (Rp7.669.256.838,50 | 7669256838.50)
 * - Tidak membulatkan nilai sebelum penjumlahan
 */
function parseNum(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  let str = String(value).trim();
  if (str === "" || str === "-" || str.toLowerCase() === "null" || str.toLowerCase() === "nan") {
    return null;
  }

  // Hapus simbol Rp, spasi, dan awalan/akhiran non-numerik
  str = str.replace(/rp/gi, "").replace(/\s+/g, "");
  if (str === "") return null;

  // Deteksi apakah ada tanda negatif
  let sign = 1;
  if (str.startsWith("-")) {
    sign = -1;
    str = str.slice(1);
  }

  const hasComma = str.includes(",");
  const hasDot = str.includes(".");
  let normalized = str;

  if (hasComma && hasDot) {
    // Pemisah terakhir adalah desimal jika diikuti 1-2 digit
    const lastComma = str.lastIndexOf(",");
    const lastDot = str.lastIndexOf(".");
    if (lastComma > lastDot && str.length - lastComma - 1 <= 2) {
      normalized = str.replace(/\./g, "").replace(",", ".");
    } else if (lastDot > lastComma && str.length - lastDot - 1 <= 2) {
      normalized = str.replace(/,/g, "");
    } else {
      normalized = str.replace(/[.,]/g, "");
    }
  } else if (hasComma) {
    const parts = str.split(",");
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = parts[0] + "." + parts[1];
    } else {
      normalized = str.replace(/,/g, "");
    }
  } else if (hasDot) {
    const parts = str.split(".");
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = parts[0] + "." + parts[1];
    } else {
      normalized = str.replace(/\./g, "");
    }
  }

  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const num = Number(normalized) * sign;
  return Number.isFinite(num) ? num : null;
}

/**
 * parseLabor(): Normalisasi data tenaga kerja secara ketat.
 * Jawaban teks seperti "Belum ada", "Blum ada", "Tidak ada", dll. diabaikan (null).
 */
function parseLabor(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? value : null;
  const str = String(value).trim();
  if (str === "" || str === "-") return null;
  if (!/^\d+([.,]\d+)*$/.test(str)) return null;
  const num = Number(str.replace(/[.,]/g, ""));
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function normalizeYesNo(value) {
  const s = String(value || "").trim().toLowerCase();
  if (s === "ya" || s === "yes" || s.startsWith("ya ")) return "Ya";
  if (s === "tidak" || s === "no" || s.startsWith("tidak ")) return "Tidak";
  return "";
}

function formatRupiahFull(num) {
  const hasFraction = Math.abs(num - Math.trunc(num)) > 1e-6;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0
  }).format(num || 0);
}

function formatRupiahShort(num) {
  const abs = Math.abs(num || 0);
  if (abs >= 1e12) return "Rp " + (num / 1e12).toFixed(1).replace(".", ",") + " T";
  if (abs >= 1e9) return "Rp " + (num / 1e9).toFixed(1).replace(".", ",") + " M";
  if (abs >= 1e6) return "Rp " + (num / 1e6).toFixed(1).replace(".", ",") + " Jt";
  if (abs >= 1e3) return "Rp " + (num / 1e3).toFixed(0) + " Rb";
  return "Rp " + (num || 0).toLocaleString("id-ID");
}

function formatShortNumber(num) {
  if (num >= 1000) return (num / 1000).toFixed(1).replace(".", ",") + "K";
  return String(num);
}

function showBanner(msg, type = "info") {
  const el = document.getElementById("statusBanner");
  el.textContent = msg;
  el.classList.remove("hidden", "error", "warning");
  if (type === "error") el.classList.add("error");
  if (type === "warning") el.classList.add("warning");
}

function hideBanner() {
  document.getElementById("statusBanner").classList.add("hidden");
}

function updateTimestamp() {
  const now = new Date();
  const formatted = now.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
  document.getElementById("lastUpdated").textContent = formatted;
}

function setRefreshLoading(loading) {
  const btn = document.getElementById("btnRefresh");
  const txt = document.getElementById("btnRefreshText");
  btn.disabled = loading;
  txt.textContent = loading ? "Memuat..." : "Refresh Data";
}

function hasRequiredHeaders(fields) {
  if (!Array.isArray(fields) || fields.length === 0) return false;
  const trimmedFields = fields.map(f => String(f || "").trim());
  return REQUIRED_COLS.every(req => trimmedFields.includes(req.trim()));
}

async function fetchAndValidateCsv(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} saat mengakses sumber data.`);
  }
  const text = await response.text();
  const trimmed = text.trim();

  // Tolak jika server mengembalikan halaman HTML bukan CSV
  if (!trimmed || /^<!doctype html|^<html/i.test(trimmed)) {
    throw new Error("Sumber data mengembalikan halaman HTML, bukan file CSV yang valid.");
  }

  return new Promise((resolve, reject) => {
    Papa.parse(trimmed, {
      header: true,
      skipEmptyLines: true,
      complete: results => {
        if (!hasRequiredHeaders(results.meta.fields)) {
          reject(new Error("Header kolom CSV tidak lengkap atau tidak sesuai format."));
          return;
        }
        const rows = (results.data || []).filter(row =>
          Object.values(row).some(v => String(v || "").trim() !== "")
        );
        if (rows.length === 0) {
          reject(new Error("File CSV tidak berisi baris data yang valid."));
          return;
        }
        resolve(rows);
      },
      error: err => reject(err)
    });
  });
}

async function loadData(isManual = false) {
  if (isFetching) return;
  isFetching = true;
  setRefreshLoading(true);

  const primaryUrl = GOOGLE_SHEET_CSV_URL.trim();
  let loadedRows = null;
  let sourceLabel = "";

  try {
    if (primaryUrl !== "") {
      loadedRows = await fetchAndValidateCsv(primaryUrl);
      sourceLabel = "Google Sheets";
    } else {
      throw new Error("URL Google Sheets belum diisi.");
    }
  } catch (primaryErr) {
    // Fallback ke data-umkm.csv
    try {
      loadedRows = await fetchAndValidateCsv(FALLBACK_CSV_URL);
      sourceLabel = "data-umkm.csv (fallback)";
      if (primaryUrl !== "") {
        showBanner(
          `Koneksi ke Google Sheets gagal (${primaryErr.message}). Menampilkan data dari ${sourceLabel}.`,
          "warning"
        );
      } else {
        showBanner(
          "URL Google Sheets belum dikonfigurasi pada script.js. Menggunakan fallback data-umkm.csv.",
          "warning"
        );
      }
    } catch (fallbackErr) {
      if (rawData.length > 0) {
        showBanner(
          "Gagal memperbarui data dari Google Sheets maupun data-umkm.csv. Mempertahankan data terakhir yang berhasil dimuat.",
          "error"
        );
      } else {
        showBanner(
          "Gagal memuat data: URL Google Sheets belum valid/kosong dan data-umkm.csv belum tersedia atau masih kosong.",
          "error"
        );
      }
    }
  }

  if (loadedRows && loadedRows.length > 0) {
    rawData = loadedRows;
    updateTimestamp();
    populateSlicers(rawData);
    applyFilters();
    if (sourceLabel === "Google Sheets") {
      if (isManual) {
        showBanner(`Data berhasil diperbarui dari Google Sheets (${rawData.length} baris).`, "info");
        setTimeout(hideBanner, 3500);
      } else {
        hideBanner();
      }
    }
  }

  isFetching = false;
  setRefreshLoading(false);
}

// ==========================================================
// SLICER / FILTER
// ==========================================================
function uniqueSorted(arr) {
  return [...new Set(arr.map(v => String(v || "").trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "id")
  );
}

function setSelectOptions(selectId, items, keepValue = true) {
  const el = document.getElementById(selectId);
  const current = keepValue ? el.value : "ALL";
  el.innerHTML = `<option value="ALL">Semua</option>`;
  items.forEach(item => {
    const opt = document.createElement("option");
    opt.value = item;
    opt.textContent = item;
    el.appendChild(opt);
  });
  el.value = keepValue && items.includes(current) ? current : "ALL";
}

function populateSlicers(data) {
  setSelectOptions("filterKecamatan", uniqueSorted(data.map(r => getVal(r, COLS.kecamatan))));
  updateKelurahanOptions();
  setSelectOptions("filterJenisUsaha", uniqueSorted(data.map(r => getVal(r, COLS.jenisUsaha))));
  setSelectOptions("filterUnggulan", uniqueSorted(data.map(r => normalizeYesNo(getVal(r, COLS.produkUnggulan)))));
  setSelectOptions("filterPeningkatan", uniqueSorted(data.map(r => normalizeYesNo(getVal(r, COLS.peningkatanOmzet)))));
}

function updateKelurahanOptions() {
  const selectedKec = document.getElementById("filterKecamatan").value;
  const subset =
    selectedKec === "ALL"
      ? rawData
      : rawData.filter(r => String(getVal(r, COLS.kecamatan)).trim() === selectedKec);
  setSelectOptions("filterKelurahan", uniqueSorted(subset.map(r => getVal(r, COLS.kelurahan))));
}

function applyFilters() {
  const kec = document.getElementById("filterKecamatan").value;
  const kel = document.getElementById("filterKelurahan").value;
  const jenis = document.getElementById("filterJenisUsaha").value;
  const unggulan = document.getElementById("filterUnggulan").value;
  const peningkatan = document.getElementById("filterPeningkatan").value;

  const filtered = rawData.filter(r => {
    if (kec !== "ALL" && String(getVal(r, COLS.kecamatan)).trim() !== kec) return false;
    if (kel !== "ALL" && String(getVal(r, COLS.kelurahan)).trim() !== kel) return false;
    if (jenis !== "ALL" && String(getVal(r, COLS.jenisUsaha)).trim() !== jenis) return false;
    if (unggulan !== "ALL" && normalizeYesNo(getVal(r, COLS.produkUnggulan)) !== unggulan) return false;
    if (peningkatan !== "ALL" && normalizeYesNo(getVal(r, COLS.peningkatanOmzet)) !== peningkatan) return false;
    return true;
  });

  updateDashboard(filtered);
}

// ==========================================================
// PERHITUNGAN & VISUALISASI
// ==========================================================
function sumColumn(data, colName, parser = parseNum) {
  let total = 0;
  let validCount = 0;
  let blankCount = 0;
  data.forEach(r => {
    const val = parser(getVal(r, colName));
    if (val !== null) {
      total += val;
      validCount++;
    } else {
      blankCount++;
    }
  });
  return { total, validCount, blankCount };
}

function countBy(data, getter) {
  const counts = {};
  data.forEach(r => {
    const key = String(getter(r) || "").trim();
    if (!key) return;
    counts[key] = (counts[key] || 0) + 1;
  });
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

function destroyChart(id) {
  if (charts[id]) {
    charts[id].destroy();
    delete charts[id];
  }
}

function updateDashboard(data) {
  const totalUmkm = data.length;
  const omzet2023 = sumColumn(data, COLS.omzet2023);
  const omzet2024 = sumColumn(data, COLS.omzet2024);
  const omzet2025 = sumColumn(data, COLS.omzet2025);
  const omzet2026 = sumColumn(data, COLS.omzet2026);

  const unggulanYa = data.filter(r => normalizeYesNo(getVal(r, COLS.produkUnggulan)) === "Ya").length;
  const unggulanTidak = data.filter(r => normalizeYesNo(getVal(r, COLS.produkUnggulan)) === "Tidak").length;
  const totalUnggulanValid = unggulanYa + unggulanTidak;

  const peningkatanYa = data.filter(r => normalizeYesNo(getVal(r, COLS.peningkatanOmzet)) === "Ya").length;
  const peningkatanTidak = data.filter(r => normalizeYesNo(getVal(r, COLS.peningkatanOmzet)) === "Tidak").length;
  const totalPeningkatanValid = peningkatanYa + peningkatanTidak;

  // SCORECARDS
  document.getElementById("kpiTotalUmkm").textContent = totalUmkm.toLocaleString("id-ID");
  document.getElementById("kpiOmzet2025").textContent = formatRupiahFull(omzet2025.total);
  document.getElementById("kpiOmzet2026").textContent = formatRupiahFull(omzet2026.total);
  document.getElementById("kpiOmzet2026Sub").textContent =
    omzet2026.blankCount > 0
      ? `${omzet2026.validCount} valid (${omzet2026.blankCount} kosong)`
      : `Akumulasi rata-rata 3 bulan terakhir`;
  document.getElementById("kpiUnggulan").textContent = unggulanYa.toLocaleString("id-ID");
  document.getElementById("kpiUnggulanSub").textContent =
    totalUnggulanValid > 0
      ? `Dari ${totalUnggulanValid} jawaban valid`
      : `Berdasarkan penilaian Monev`;

  // GRAFIK 1: Tren Omzet UMKM 2023-2025
  destroyChart("chartOmzetTrend");
  charts.chartOmzetTrend = new Chart(document.getElementById("chartOmzetTrend"), {
    type: "bar",
    data: {
      labels: ["2023", "2024", "2025"],
      datasets: [{
        data: [omzet2023.total, omzet2024.total, omzet2025.total],
        backgroundColor: ["#2d74c4", "#2568b8", "#1d5ca8"],
        borderRadius: 6,
        maxBarThickness: 120
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 26, left: 6, right: 6 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          anchor: "end",
          align: "top",
          color: "#0a2342",
          font: { weight: "700", size: 11 },
          formatter: v => formatRupiahShort(v)
        },
        tooltip: { callbacks: { label: ctx => formatRupiahFull(ctx.raw) } }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { callback: v => formatRupiahShort(v), color: "#4b6584", font: { size: 10.5 } },
          grid: { color: "#e6eef8" }
        },
        x: { grid: { display: false }, ticks: { color: "#0a2342", font: { weight: "600" } } }
      }
    }
  });

  // GRAFIK 2: Top 10 Jenis Usaha
  const jenisEntries = countBy(data, r => getVal(r, COLS.jenisUsaha)).slice(0, 10);
  destroyChart("chartJenisUsaha");
  charts.chartJenisUsaha = new Chart(document.getElementById("chartJenisUsaha"), {
    type: "bar",
    data: {
      labels: jenisEntries.map(e => e[0]),
      datasets: [{
        data: jenisEntries.map(e => e[1]),
        backgroundColor: jenisEntries.map((_, i) => {
          const shades = ["#1565c0","#1e73cc","#2d82d6","#4291df","#58a0e6","#6eaeea","#84bbee","#99c8f2","#aed5f6","#c0e0fa"];
          return shades[i] || "#c0e0fa";
        }),
        borderRadius: 4,
        barThickness: 14
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { right: 34 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          anchor: "end",
          align: "right",
          color: "#0a2342",
          font: { weight: "700", size: 10.5 }
        }
      },
      scales: {
        x: { beginAtZero: true, ticks: { color: "#4b6584", font: { size: 10 } }, grid: { color: "#e6eef8" } },
        y: { grid: { display: false }, ticks: { color: "#0a2342", font: { size: 10.5 } } }
      }
    }
  });

  // GRAFIK 3: Persebaran Kecamatan
  const kecEntries = countBy(data, r => getVal(r, COLS.kecamatan));
  destroyChart("chartKecamatan");
  charts.chartKecamatan = new Chart(document.getElementById("chartKecamatan"), {
    type: "bar",
    data: {
      labels: kecEntries.map(e => e[0]),
      datasets: [{
        data: kecEntries.map(e => e[1]),
        backgroundColor: "#3e8ce0",
        borderRadius: 5,
        maxBarThickness: 46
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          anchor: "end",
          align: "top",
          color: "#0a2342",
          font: { weight: "700", size: 10.5 }
        }
      },
      scales: {
        y: { beginAtZero: true, ticks: { color: "#4b6584", font: { size: 10 } }, grid: { color: "#e6eef8" } },
        x: { grid: { display: false }, ticks: { color: "#0a2342", font: { size: 10 } } }
      }
    }
  });

  // GRAFIK 4: Donut Status Produk Unggulan
  const pctUnggulanYa = totalUnggulanValid > 0 ? ((unggulanYa / totalUnggulanValid) * 100).toFixed(1) : "0.0";
  document.getElementById("donutCenterText").innerHTML = `<strong>${pctUnggulanYa}%</strong><span>${unggulanYa} UMKM</span>`;

  destroyChart("chartUnggulan");
  charts.chartUnggulan = new Chart(document.getElementById("chartUnggulan"), {
    type: "doughnut",
    data: {
      labels: ["Ya", "Tidak"],
      datasets: [{
        data: [unggulanYa, unggulanTidak],
        backgroundColor: ["#0f3566", "#9cc5f4"],
        borderWidth: 2,
        borderColor: "#ffffff"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "60%",
      plugins: {
        legend: { position: "right", labels: { boxWidth: 12, color: "#0a2342", font: { size: 11 } } },
        tooltip: {
          callbacks: {
            label: ctx => {
              const pct = totalUnggulanValid > 0 ? ((ctx.raw / totalUnggulanValid) * 100).toFixed(1) : "0.0";
              return `${ctx.label}: ${ctx.raw} (${pct}% dari ${totalUnggulanValid} valid)`;
            }
          }
        },
        datalabels: {
          color: ctx => (ctx.dataIndex === 0 ? "#ffffff" : "#0a2342"),
          font: { weight: "700", size: 10.5 },
          formatter: v => (totalUnggulanValid > 0 && v > 0 ? ((v / totalUnggulanValid) * 100).toFixed(1) + "%" : "")
        }
      }
    }
  });

  // GRAFIK 5: Pie Peningkatan Omzet
  destroyChart("chartPeningkatan");
  charts.chartPeningkatan = new Chart(document.getElementById("chartPeningkatan"), {
    type: "pie",
    data: {
      labels: ["Ya", "Tidak"],
      datasets: [{
        data: [peningkatanYa, peningkatanTidak],
        backgroundColor: ["#0f3566", "#9cc5f4"],
        borderWidth: 2,
        borderColor: "#ffffff"
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "right", labels: { boxWidth: 12, color: "#0a2342", font: { size: 11 } } },
        tooltip: {
          callbacks: {
            label: ctx => {
              const pct = totalPeningkatanValid > 0 ? ((ctx.raw / totalPeningkatanValid) * 100).toFixed(1) : "0.0";
              return `${ctx.label}: ${ctx.raw} (${pct}% dari ${totalPeningkatanValid} valid)`;
            }
          }
        },
        datalabels: {
          color: ctx => (ctx.dataIndex === 0 ? "#ffffff" : "#0a2342"),
          font: { weight: "700", size: 10.5 },
          formatter: v => (totalPeningkatanValid > 0 && v > 0 ? ((v / totalPeningkatanValid) * 100).toFixed(1) + "%" : "")
        }
      }
    }
  });

  // GRAFIK 6: Line Perkembangan Tenaga Kerja
  const tkData = [
    sumColumn(data, COLS.tk2023, parseLabor).total,
    sumColumn(data, COLS.tk2024, parseLabor).total,
    sumColumn(data, COLS.tk2025, parseLabor).total,
    sumColumn(data, COLS.tk2026, parseLabor).total
  ];
  destroyChart("chartTenagaKerja");
  charts.chartTenagaKerja = new Chart(document.getElementById("chartTenagaKerja"), {
    type: "line",
    data: {
      labels: ["2023", "2024", "2025", "2026"],
      datasets: [{
        data: tkData,
        borderColor: "#1d63b8",
        backgroundColor: "#1d63b8",
        borderWidth: 2.5,
        pointRadius: 4.5,
        tension: 0.2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 22, right: 16 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          align: "top",
          color: "#0a2342",
          font: { weight: "700", size: 10.5 },
          formatter: v => formatShortNumber(v)
        },
        tooltip: { callbacks: { label: ctx => `${ctx.raw.toLocaleString("id-ID")} tenaga kerja` } }
      },
      scales: {
        y: { beginAtZero: true, ticks: { callback: v => formatShortNumber(v), color: "#4b6584", font: { size: 10 } }, grid: { color: "#e6eef8" } },
        x: { grid: { display: false }, ticks: { color: "#0a2342", font: { size: 11 } } }
      }
    }
  });

  // GRAFIK 7: Perkembangan Aset UMKM
  const asetData = [
    sumColumn(data, COLS.aset2022).total,
    sumColumn(data, COLS.aset2023).total,
    sumColumn(data, COLS.aset2024).total,
    sumColumn(data, COLS.aset2025).total
  ];
  destroyChart("chartAset");
  charts.chartAset = new Chart(document.getElementById("chartAset"), {
    type: "bar",
    data: {
      labels: ["2022", "2023", "2024", "2025"],
      datasets: [{
        data: asetData,
        backgroundColor: "#3e8ce0",
        borderRadius: 5,
        maxBarThickness: 54
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24 } },
      plugins: {
        legend: { display: false },
        datalabels: {
          anchor: "end",
          align: "top",
          color: "#0a2342",
          font: { weight: "700", size: 10.5 },
          formatter: v => formatRupiahShort(v)
        },
        tooltip: { callbacks: { label: ctx => formatRupiahFull(ctx.raw) } }
      },
      scales: {
        y: { beginAtZero: true, ticks: { callback: v => formatRupiahShort(v), color: "#4b6584", font: { size: 10 } }, grid: { color: "#e6eef8" } },
        x: { grid: { display: false }, ticks: { color: "#0a2342", font: { size: 11 } } }
      }
    }
  });

  // PANEL INSIGHTS OTOMATIS
  const insightsEl = document.getElementById("insightsList");
  if (totalUmkm === 0) {
    insightsEl.innerHTML = `<li>Belum ada data yang sesuai filter atau sumber CSV belum berisi data.</li>`;
    return;
  }

  const omzetYears = [
    { year: "2023", val: omzet2023.total },
    { year: "2024", val: omzet2024.total },
    { year: "2025", val: omzet2025.total }
  ].sort((a, b) => b.val - a.val);

  const topJenis = jenisEntries[0] ? `${jenisEntries[0][0]} (${jenisEntries[0][1]} UMKM)` : "-";
  const topKec = kecEntries[0] ? `${kecEntries[0][0]} (${kecEntries[0][1]} UMKM)` : "-";
  const pctPeningkatan = totalPeningkatanValid > 0 ? ((peningkatanYa / totalPeningkatanValid) * 100).toFixed(1) : "0.0";

  insightsEl.innerHTML = `
    <li>Total omzet tertinggi tercatat pada tahun <strong>${omzetYears[0].year}</strong> (${formatRupiahShort(omzetYears[0].val)}).</li>
    <li>Jenis usaha terbanyak adalah <strong>${topJenis}</strong>, dan kecamatan terbanyak di <strong>${topKec}</strong>.</li>
    <li>Sebanyak <strong>${pctPeningkatan}%</strong> (${peningkatanYa} dari ${totalPeningkatanValid} valid) melaporkan peningkatan omzet, dengan <strong>${unggulanYa} UMKM</strong> (${pctUnggulanYa}% dari ${totalUnggulanValid} valid) berstatus Produk Unggulan.</li>
  `;
}

// ==========================================================
// EVENT LISTENERS & AUTO REFRESH
// ==========================================================
document.getElementById("filterKecamatan").addEventListener("change", () => {
  updateKelurahanOptions();
  applyFilters();
});
document.getElementById("filterKelurahan").addEventListener("change", applyFilters);
document.getElementById("filterJenisUsaha").addEventListener("change", applyFilters);
document.getElementById("filterUnggulan").addEventListener("change", applyFilters);
document.getElementById("filterPeningkatan").addEventListener("change", applyFilters);

document.getElementById("btnResetFilter").addEventListener("click", () => {
  document.getElementById("filterKecamatan").value = "ALL";
  updateKelurahanOptions();
  document.getElementById("filterKelurahan").value = "ALL";
  document.getElementById("filterJenisUsaha").value = "ALL";
  document.getElementById("filterUnggulan").value = "ALL";
  document.getElementById("filterPeningkatan").value = "ALL";
  applyFilters();
});

document.getElementById("btnRefresh").addEventListener("click", () => loadData(true));

window.addEventListener("DOMContentLoaded", () => {
  loadData(false);
  if (autoRefreshTimer) clearInterval(autoRefreshTimer);
  autoRefreshTimer = setInterval(() => loadData(false), AUTO_REFRESH_INTERVAL_MS);
});
