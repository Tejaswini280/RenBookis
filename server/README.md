# RenBooks Server

Backend API using Express, Prisma, and PostgreSQL.

## Requirements
- Node 18+
- PostgreSQL (or Docker Desktop)

## Setup
1. Create `.env` in `server/` with:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/renbooks?schema=public
PORT=4000
JWT_SECRET=replace_me
S3_REGION=ap-south-1
S3_BUCKET=your-bucket
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
GOOGLE_APPLICATION_CREDENTIALS=/abs/path/service-account.json
```

2. Install dependencies:
```
cd server
npm i
```

3. Start Postgres (optional via Docker):
```
docker compose up -d db
```

4. Apply migrations and seed:
```
npx prisma migrate dev
npx tsx prisma/seed.ts
```

5. Run API:
```
npm run dev
```

API base URL: `http://localhost:4000`
