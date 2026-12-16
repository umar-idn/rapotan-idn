# Deploy ke Vercel

Website ini adalah static site (HTML/CSS/JS), tanpa build step dan tanpa backend.

## Cara 1 — Paling cepat (drag & drop)
1. Buka https://vercel.com/new
2. Login / daftar pakai GitHub, GitLab, atau email.
3. Tarik (drag) folder project ini ke halaman "Deploy".
4. Vercel akan mendeteksi `index.html` otomatis.
5. Klik **Deploy**.

URL yang didapat:
- `/` → Mode Detail
- `/presentasi` → Mode Presentasi (berkat `cleanUrls` di `vercel.json`)

## Cara 2 — Lewat GitHub (disarankan untuk update berkala)
1. Push folder ini ke repository GitHub baru.
2. Di Vercel → **Add New → Project**, lalu import repo tersebut.
3. Framework preset: **Other / Static**.
   - Build Command: kosong
   - Output Directory: kosong (root)
4. Klik **Deploy**.
5. Setiap kali kamu edit `data.js` lalu push, Vercel auto-deploy ulang.

## Catatan penting
- **Update data panitia** tetap dilakukan di `data.js`, lalu deploy ulang (atau push ke GitHub kalau sudah terhubung).
- Aset yang dipakai: `logo idn 1.png`, `logo idn 2.png`, `Maps daerah IDN Solo.jpeg`, `idnsolo gedung.png`.
- File lama (`Maps daerah IDN Solo lama.jpeg`, `idnsolo gedung(gk jadi).jpg`, `.DS_Store`) sudah dikecualikan lewat `.vercelignore`.
- `vercel.json` mengaktifkan clean URL, jadi `/presentasi.html` otomatis jadi `/presentasi`.

## Cek setelah deploy
- Buka URL utama → pastikan statistik, peta, dan tabel tampil.
- Buka `/presentasi` → pastikan marker dan popup berfungsi.
- Hard refresh (`Cmd+Shift+R`) kalau ada tampilan lama masih tersimpan di cache.
