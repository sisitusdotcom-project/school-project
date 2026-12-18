# Panduan Sinkronisasi Data Master SSOT (Tim IT)
Sistem ini mendukung dua cara sinkronisasi aman berbasis **SSOT & Upsert** (tanpa menimpa jadwal mengajar, pemetaan guru mapel, nilai, atau presensi):

## 1. Lewat Dashboard Web (Direkomendasikan)
1. Masuk ke portal login sebagai Tim IT / Admin, lalu buka menu **Sinkronisasi SSOT & Impor** (`#/it-admin/sync`).
2. Gunakan panel **Audit & Perbaikan Relasi SSOT Lintas-Node** untuk memindai dan menyelaraskan link antara `students`, `classes`, `ummi_classes`, `users`, `personnel/directory`, `public/gtk`, `library/members`, dan `settings/lastNis`.
3. Untuk memasukkan data siswa baru atau GTK baru secara massal, unggah berkas `.tsv` atau `.xlsx` pada panel **Impor Batch Upsert**, klik **Pratinjau Perubahan (Dry-Run)**, lalu klik **Terapkan Sinkronisasi**.

## 2. Lewat CLI (`backend-tools/sync-master.js`)
Letakkan `data-siswa.tsv` dan/atau `data-guru.tsv` terbaru di `backend-tools/data/`.

Simulasi terlebih dahulu (aman, tidak mengubah database):
```bash
node sync-master.js --dry-run
```

Terapkan ke Firebase RTDB dan buat akun Firebase Auth yang belum ada:
```bash
node sync-master.js --apply
```

Opsi tambahan:
- `--only=students` : hanya proses `data-siswa.tsv`
- `--only=gtk` : hanya proses `data-guru.tsv`
- `--repair-only` : hanya perbaiki relasi SSOT lintas node tanpa membaca TSV

> Catatan: Skrip lama (`generate-db.js`, `sync-rtdb.js`, `execute-sync-students.js`) bersifat legacy/sekali pakai dan tidak disarankan untuk operasional data berjalan.
