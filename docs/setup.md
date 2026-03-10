# YT Automation OS Setup

## 1) Supabase
Run SQL in order:
1. `supabase/migrations/20260803_init.sql`
2. `supabase/seed.sql`

## 2) Environment
Copy `.env.example` to `.env.local` and fill values.

## 3) Run app
```bash
npm install
npm run dev
```

## 4) Automation endpoints
- `POST /api/pipeline/run-next` with `{ "channelId": "<uuid>" }`
- `POST /api/publish/process-next`
- `POST /api/cron/tick` with `x-cron-secret`
