# Auth Service

Layanan untuk daftar user dan login.

## Fitur
- Enkripsi password pakai bcrypt.
- Token JWT untuk akses.
- Validasi token internal.
- DB PostgreSQL sendiri (auth_db).
- Pakai Prisma Migrate.

## API
Endpoint: http://localhost:3001/graphql

Mutasi:
- register: Buat user baru.
- login: Ambil token JWT.

Query:
- validateToken: Cek token sah atau tidak.

## Test
Jalankan: npm test
