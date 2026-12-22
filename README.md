# Bookdrift

Bookdrift is a mobile-first reading room: a decorated bookshelf, a release tracker, book discovery, and public reader profiles. It installs as a PWA on `bookdrift.app` and is structured so Stage 2 can wrap the same web app with Capacitor. The planned store bundle ID is `app.bookdrift`.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The first request creates `data/bookdrift.db`, applies migrations, and seeds demo readers.

One-click demo login opens the sample `demo` shelf. The other seeded readers are public rooms you can browse.

## What you can do

- Arrange face-out covers and procedural spines in gallery rooms. Drag a book, or use **Tap to move** so scrolling stays reliable on a phone.
- Swap wall, window, light, shelf material, rug, lamp, plants, art, and trinkets. Milestone and seasonal trinkets unlock as you read, import, and watch releases.
- Search Open Library and Google Books, scan an ISBN with the camera, or type one. Import a Goodreads or StoryGraph CSV.
- Open Cozy Read for a session timer, looping rain, fireplace, café, and thunder soundscapes, and attach Spotify or Apple Music reading playlists.
- Follow authors, watch titles, correct a slipped date, and preview the email digest with no mail keys.
- Browse editorial lists, shelf recommendations, and other readers' public rooms.

## Custom domain

The production site is meant to live at `https://bookdrift.app`.

### Vercel

1. Import the repository.
2. Set `DATABASE_URL` to a Postgres connection string. SQLite files do not survive serverless restarts.
3. Optionally set `RESEND_API_KEY` or `SMTP_URL`, plus `APP_URL=https://bookdrift.app`.
4. Add `bookdrift.app` in the Vercel project settings and point DNS at Vercel.

The production build runs `scripts/migrate.mjs`, which applies SQL migrations when `DATABASE_URL` is Postgres.

### Self-hosted Docker

```bash
docker compose up --build
```

The compose file stores SQLite on the `bookdrift-data` volume. Put a reverse proxy such as Caddy or nginx in front and terminate TLS for `bookdrift.app`. To use Postgres instead, set `DATABASE_URL=postgres://...` and the app switches drivers automatically.

## Email alerts

v1 uses email, not Web Push. Preferences live on the You page.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Send digest mail through Resend |
| `RESEND_FROM` | From address for Resend |
| `SMTP_URL` | Reserved for an SMTP relay |
| `SMTP_FROM` | From address for SMTP |

With neither key set, **Preview email digest** still renders the message so the flow is verifiable.

## Capacitor, Stage 2

`capacitor.config.ts` sets the app name to Bookdrift and the bundle ID to `app.bookdrift`. The web UI uses same-origin `/api` routes, the manifest, the service worker, and `env(safe-area-inset-*)` padding, so a Capacitor shell can load `https://bookdrift.app` without rewriting shelf, auth, or import logic.

```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap add ios
npx cap add android
```

## Scripts

- `npm run dev` — local server
- `npm run typecheck` — TypeScript
- `npm run build` — production build and Postgres migrations
- `npm start` — serve the production build on `0.0.0.0` and `PORT` (default `3000`)

### Render

Create a Web Service from this repository and choose the Docker runtime. Render builds the root `Dockerfile` and injects `PORT`. The container listens on `0.0.0.0` and creates the SQLite schema and demo seed on first boot.

No database URL is required for the free tier. SQLite lives at `/data/bookdrift.db` and is recreated when the ephemeral disk resets. Optionally set `APP_URL` to the Render URL, and `RESEND_API_KEY` or `SMTP_URL` if you want digest mail. Point the health check at `/api/health`.
