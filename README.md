# Healthcare Scheduling System (Microservices)

Sistem atur jadwal klinik. Pakai microservices. Handal. Aman. Siap produksi.

## Arsitektur Sistem

Tiga layanan utama terpisah total.

- Auth Service (Port 3001): Daftar user. Login. Cek JWT. Pakai DB sendiri.
- Schedule Service (Port 3002): Urus pasien, dokter, jadwal. Ada Redis Cache. Ada cek bentrok. Ada A/B Testing. Pakai DB sendiri. Ada retry kalau Auth Service sibuk.
- Notification Service: Proses antrian email asinkron pakai Redis.
- Database: Dua instance PostgreSQL terpisah (db-auth dan db-schedule). Isolasi data.

## Cara Jalan Project

Syarat: Docker & Docker Compose.

Langkah:
1. Bangun infrastruktur:
   docker-compose up -d --build
2. Jalankan Migrasi Database (Wajib):
   docker exec healthcare-scheduling-auth-service-1 npx prisma migrate deploy
   docker exec healthcare-scheduling-schedule-service-1 npx prisma migrate deploy

## Konfigurasi Environment

Variabel penting di file .env tiap service:
- DATABASE_URL: Jalur ke DB masing-masing.
- JWT_SECRET: Kunci rahasia token.
- REDIS_HOST: Alamat server Redis.
- AUTH_SERVICE_URL: Lokasi internal Auth Service.

## Pengujian

Folder testing/ ada alat bantu:
- Postman Collection: Healthcare_Scheduling.postman_collection.json
- Query GraphQL: auth_queries.gql dan schedule_queries.gql

Eksekusi Test:
- Unit Test: npm test (di tiap folder)
- E2E Test: npm run test:e2e (di schedule-service)
- Live Test API: npx ts-node test/live-test.ts

## Skenario A/B Testing

Mutasi createSchedule punya argumen version:
- Versi A (Default): Ketat. Blokir kalau dokter ada jadwal bentrok.
- Versi B: Longgar. Izinkan bentrok, tulis peringatan di log.

## Optimasi Query

Daftar dokter di simpan di Redis Cache. Cepat. Mengurangi beban database.
