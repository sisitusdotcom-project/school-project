# Panduan Deploy Cloudflare Worker Auth Admin (`auth-admin-worker.js`)

Worker ini memungkinkan web app (Portal Admin & Form SPMB Publik) membuat akun Firebase Authentication dengan **User UID seragam** (`SISWA_<NIS>` dan `GTK_<NAMA>`) tanpa menjalankan skrip CLI manual.

## 1. Buat & Deploy Worker di Cloudflare
1. Masuk ke Dashboard Cloudflare → **Workers & Pages** → **Create Worker** (misal nama: `musada-auth`).
2. Salin seluruh isi [auth-admin-worker.js](file:///e:/web-projects/MUSADA.SCH.ID/login/workers/auth-admin-worker.js) ke editor Worker, lalu klik **Deploy**.
3. Catat URL Worker yang terbit (misal `https://musada-auth.sisitusdotcom.workers.dev/`).

## 2. Tambahkan Secrets di Settings → Variables and Secrets
Ambil nilai `client_email` dan `private_key` dari file JSON Service Account Firebase Anda (`backend-tools/keys/...json`), lalu simpan sebagai **Secret (Encrypted)**:
- `FIREBASE_CLIENT_EMAIL` : nilai `client_email`
- `FIREBASE_PRIVATE_KEY` : nilai `private_key` (termasuk `-----BEGIN PRIVATE KEY-----` sampai `-----END PRIVATE KEY-----`)
- `FIREBASE_PROJECT_ID` : `musada-sd` (opsional, default sudah `musada-sd`)
- `FIREBASE_DATABASE_URL` : `https://musada-sd-default-rtdb.firebaseio.com` (opsional, default sudah sesuai)

## 3. Hubungkan ke Aplikasi Web (1 Baris Konfigurasi)
Buka [firebase-config.js](file:///e:/web-projects/MUSADA.SCH.ID/login/public/assets/js/firebase-config.js) dan isi `authWorkerUrl` dengan URL Worker Anda:
```js
authWorkerUrl: "https://musada-auth.sisitusdotcom.workers.dev/"
```
Karena baik portal `/login/` maupun halaman publik `/spmb.html` membaca file tersebut, keduanya otomatis terhubung ke Worker yang sama.
