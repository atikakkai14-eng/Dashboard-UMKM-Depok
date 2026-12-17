==========================================================
DASHBOARD MONITORING DAN EVALUASI KINERJA UMKM KOTA DEPOK
==========================================================

Daftar File:
1. index.html      - Struktur halaman utama dashboard
2. style.css       - Tampilan Modern Blue Business Analytics (responsif desktop & Google Sites)
3. script.js       - Logika parsing angka, validasi CSV, auto-refresh 5 menit, slicer, Chart.js
4. data-umkm.csv   - Template header kolom publik (tanpa data pribadi responden)
5. README.txt      - Panduan penggunaan dan deployment

Catatan Privasi Data:
- JANGAN memasukkan nama lengkap responden, nomor HP, alamat rumah, alamat produksi,
  foto, maupun catatan pribadi ke dalam data-umkm.csv atau CSV publik Google Sheets.
- Gunakan hanya kolom analitik seperti pada header data-umkm.csv.

Cara Menghubungkan ke Google Sheets:
1. Impor data analitik Anda ke Google Sheets.
2. Klik File -> Share -> Publish to web.
3. Pilih sheet yang sesuai dan format "Comma-separated values (.csv)".
4. Salin URL CSV yang dihasilkan, lalu tempelkan ke baris atas file script.js:
   const GOOGLE_SHEET_CSV_URL = "URL_CSV_ANDA";

Logo Resmi Kota Depok:
- Simpan file logo resmi Kota Depok dengan nama "logo-depok.png" di folder yang sama
  dengan index.html. Jika belum ada, placeholder netral akan ditampilkan otomatis.

Deploy ke GitHub & Netlify:
1. Unggah seluruh file ke repository GitHub.
2. Hubungkan repository ke Netlify (tanpa build command, publish directory: /).
3. Gunakan URL Netlify untuk disematkan ke Google Sites melalui fitur Embed.
