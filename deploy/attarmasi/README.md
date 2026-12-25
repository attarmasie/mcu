# Deployment MCU lewat GitHub Actions

Workflow `.github/workflows/mcu.yml` menguji pull request dan push ke main dengan
PostgreSQL sementara. Job deploy hanya mengambil artefak build yang lulus dari
main. Gunakan **Run workflow** pada branch main untuk deploy manual.
Jika perlu mengulang deployment yang gagal, ulangi seluruh workflow.

Tambahkan dua repository secrets di **Settings → Secrets and variables → Actions**.

| Nama | Nilai |
| --- | --- |
| MCU_SSH_KEY | Seluruh isi private key OpenSSH khusus deployment, termasuk baris pembuka dan penutup |
| MCU_SSH_TARGET | user@host tujuan SSH, port 22 |

Jangan menyimpan private key dalam repo. Host key Ed25519 dipasang di workflow
dengan alias attarmasi-mcu. Verifikasi identitas server sebelum mengganti host key.
Lindungi branch main dan batasi siapa yang bisa mengubah workflow dan secrets.

## Server

Konfigurasi tetap di direktori privat ~/mcu. Compose menggunakan volume mcu_data.
Akses web terikat di 127.0.0.1:3080. Gunakan tunnel SSH untuk akses privat.
File .env di server berisi DB_PASSWORD dan JWT_SECRET acak yang dipertahankan
antarversi. bootstrap-password hanya untuk admin pertama dan dipindahkan ke
admin-password setelah seeding. Ganti kata sandi admin setelah login pertama.

Kunci publik deploy dibatasi melalui authorized_keys dengan restrict dan forced
command ke receive.sh. Workflow mengirim hanya api, seed dan web melalui stdin.
Konfigurasi infrastruktur (compose.yaml, nginx.conf, receive.sh dan backup-db.sh)
dikelola terpisah di server agar paket aplikasi tidak menimpa konfigurasi itu.

Untuk memeriksa layanan melalui sesi SSH setelah deploy berhasil, jalankan

```bash
cd ~/mcu
export RELEASE="$(cat current)"
docker compose ps
curl -fsS http://127.0.0.1:3080/health
```

Backup sebelum migrasi disimpan dalam ~/mcu-backups. Jika pemeriksaan kesehatan
gagal, penerima mencoba menjalankan versi aplikasi sebelumnya. Database tidak
dipulihkan otomatis. Pertahankan kompatibilitas skema lintas versi. Pantau ruang
disk rilis dan backup serta simpan salinan terenkripsi di luar server.
