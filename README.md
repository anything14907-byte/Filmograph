# StreamForge

A local-first, algorithm-free video uploading, adaptive HLS streaming, and community learning platform built with **React 19**, **Vite**, **TypeScript**, **Tailwind CSS**, **Lucide Icons**, and **hls.js**.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173` — StreamForge seeds 6 open-source HLS/MP4 videos across Tech, Engineering, Science, Design, Music, and Tutorials directly into IndexedDB with zero backend setup.

## Optional Production Cloud Hooks

Copy `.env.example` to `.env` and set your endpoints to switch `StorageService` from local IndexedDB to **Supabase (PostgreSQL)** + **Cloudflare R2 / S3**:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_R2_BUCKET_URL=https://your-r2-bucket.example.com
```
