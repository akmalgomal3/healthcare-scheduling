# Schedule Service

Layanan inti urus janji temu dokter.

## Fitur
- Kelola data Pasien dan Dokter.
- Buat jadwal janji temu.
- Cek bentrok otomatis.
- A/B Testing: Pilih mode Strict atau Permissive.
- Redis Cache: Percepat ambil daftar dokter.
- Resilience: Coba lagi (retry) kalau Auth Service lambat.
- DB PostgreSQL sendiri (schedule_db).

## API
Endpoint: http://localhost:3002/graphql
Butuh header: Authorization: Bearer <token>

## Test
- Unit: npm test
- E2E: npm run test:e2e
- Live: npx ts-node test/live-test.ts
