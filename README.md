# MCU Attarmasi - Medical Clinic Management System

Monorepo project dengan Golang backend dan React frontend untuk sistem manajemen klinik.

## 📋 Quick Start

### 1. Setup Dependencies

```bash
npm run install:all
```

### 2. Generate API Code

```bash
npm run generate
```

### 3. Run dengan Docker Compose

```bash
docker compose up -d --build
```

### 4. Seed Database dengan Admin User

```bash
npm run seed:docker
```

**Admin Credentials:**
- Email: `admin@mail.com`
- Password: `mcuattarmasi`

### 5. Access Services

- **Frontend**: http://localhost:80
- **Backend API**: http://localhost:8080
- **Swagger UI**: http://localhost:8081 (username: admin, password: your_swagger_password_here)
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379
- **RedisInsight**: http://localhost:5540

## 🛠️ Development

### Run Locally (without Docker)

```bash
# Development mode (BE + FE)
npm run dev

# Backend only
npm run dev:be

# Frontend only
npm run dev:fe
```

### Database Seeding

```bash
# Local development
npm run seed

# In Docker container
npm run seed:docker
```

## 📚 Documentation

- **API Documentation**: See [SWAGGER_SETUP.md](./SWAGGER_SETUP.md)
- **Database Seeder**: See [backend/SEEDER.md](./backend/SEEDER.md)
- **Docusaurus**: `npm run docs:code` (http://localhost:3000)

## 🏗️ Project Structure

```
.
├── backend/          # Golang API server
├── frontend/         # React + Vite frontend
├── contracts/        # OpenAPI specifications
├── docs/            # Documentation (Docusaurus)
│   └── docs/
│       └── swagger/ # Swagger UI setup
└── docker-compose.yml
```

## 📝 Available Scripts

```bash
npm run help         # Show all available commands
npm run install:all  # Install all dependencies
npm run generate     # Generate API code from OpenAPI
npm run seed         # Seed database
npm run dev          # Run development servers
npm run build        # Build all
npm run docs         # Open documentation
```

## 🔐 Default Credentials

### Admin User
- Email: `admin@mail.com`
- Password: `mcuattarmasi`

### Database (PostgreSQL)
- User: `admin`
- Password: `redminote8`
- Database: `mcu_attarmasi`

### Redis
- Password: `redminote8`

### Swagger UI (Production)
- Username: `admin`
- Password: Set in `.env.production`

## 🚀 Deployment

### Build Production Images

```bash
docker compose up -d --build
```

### Environment Variables

Update `backend/.env.production` for production configuration.

## 📦 Tech Stack

### Backend
- Golang 1.25+
- Gin (HTTP framework)
- GORM (ORM)
- PostgreSQL
- Redis
- JWT Authentication

### Frontend
- React 18+
- TypeScript
- Vite
- TanStack Router
- TanStack Query
- Shadcn/ui
- Tailwind CSS

## 📄 License

Private project for MCU Attarmasi.

## Update Docker dengan data lama

Dari direktori dan nama proyek Compose yang sama, pastikan PostgreSQL lama
sedang berjalan. Setelah menyiapkan dependensi dan menjalankan `npm run generate`,
gunakan `npm run update:docker`. Perintah ini membangun frontend dan backend,
membuat backup, membaca seluruh arsip dengan pg_restore, lalu memperbarui
kedua layanan tanpa membuat ulang PostgreSQL. Jika backup gagal, proses berhenti
sebelum layanan diganti. Periksa `docker compose logs backend` setelah update.
Perintah biasa `docker compose up` tidak menjalankan backup ini.

Jalankan `npm run db:backup` untuk mencadangkan secara terpisah. Lokasi bawaan
adalah `$HOME/mcu-backups`, bisa diatur dengan `MCU_BACKUP_DIR`. Arsip memuat
data medis dan tidak dienkripsi oleh skrip. Gunakan penyimpanan terenkripsi
dengan akses terbatas dan simpan salinan di luar server. Jangan hapus volume
postgres_data atau menjalankan `docker compose down -v` saat update.

Untuk uji pemulihan, gunakan nama database baru dan arsip yang dipilih.
Jalankan langkah kedua hanya jika langkah pertama berhasil.

```bash
docker compose exec -T postgres sh -ec 'createdb -U "$POSTGRES_USER" mcu_recovery' &&
docker compose exec -T postgres sh -ec 'pg_restore --exit-on-error --single-transaction -U "$POSTGRES_USER" -d mcu_recovery' < /path/to/backup.dump
```

Verifikasi data pada mcu_recovery sebelum mempertimbangkan perpindahan aplikasi.
Backup hanya memuat data hingga saat pg_dump mengambil snapshot.

### Menambah fitur backend

Migrasi di `backend/internal/database/migrations.go` berjalan saat startup.
Tambahkan langkah bernomor di akhir daftar dan pertahankan langkah lama.
Gunakan kolom baru nullable atau tabel baru, lalu isi data secara bertahap.
Jangan menghapus, mengganti nama atau mengubah tipe kolom lama saat startup.
Perubahan model saja tidak akan memperbarui kolom tabel yang sudah ada.
Jika migrasi gagal, transaksi dibatalkan dan backend berhenti. Periksa log dan
buat migrasi kompatibel, jangan menghapus tabel atau riwayat migrasi.

Untuk tes integrasi, set `MCU_TEST_POSTGRES_DSN` ke PostgreSQL khusus pengujian
yang mengizinkan pembuatan schema. Jalankan `go test ./internal/database -count=1`
dari direktori backend.
