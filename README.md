# 🏏 Cricket Auction Management System

A production-quality, local Cricket Auction Management System built with a modern full-stack TypeScript monorepo.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, React Router v6 |
| **UI** | Lucide React, Custom design system |
| **HTTP Client** | Axios |
| **Realtime** | Socket.IO (client) |
| **Backend** | Node.js, Express, TypeScript |
| **Database** | MongoDB 7 (replica set – enables transactions) |
| **ODM** | Mongoose |
| **Realtime** | Socket.IO (server) |
| **Image Processing** | Sharp |
| **Validation** | Zod |
| **Logging** | Winston |
| **Dev tooling** | npm workspaces, tsx, concurrently, Docker Compose |

---

## Project Structure

```
cricket-auction-system/
├── client/                   # React/Vite frontend
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   │   └── ui/           # Base design-system components
│   │   ├── layouts/          # AdminLayout, ProjectorLayout
│   │   ├── lib/              # axios instance, socket helper
│   │   ├── pages/            # One file per route
│   │   ├── styles/           # globals.css (Tailwind + design tokens)
│   │   └── types/            # Shared TypeScript interfaces
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
│
├── server/                   # Express API + Socket.IO
│   ├── src/
│   │   ├── config/           # env, database, logger, socket
│   │   ├── middlewares/      # errorHandler, notFound, validate
│   │   ├── routes/           # health, players, teams, auction, settings
│   │   └── utils/            # AppError, response helpers
│   ├── tsconfig.json
│   └── package.json
│
├── storage/                  # Uploaded images (gitignored)
│   ├── players/
│   ├── teams/
│   └── posters/
│
├── docs/                     # Architecture notes
├── scripts/                  # Docker init scripts
├── docker-compose.yml        # MongoDB replica set
└── package.json              # npm workspace root
```

---

## Prerequisites

- **Node.js** ≥ 20
- **npm** ≥ 10
- **Docker Desktop** (for MongoDB)

---

## Quick Start

### 1. Clone & install

```bash
git clone <repo-url>
cd cricket-auction-system
npm install
```

### 2. Start MongoDB (Docker)

```bash
docker compose up -d
```

This starts a **single-node MongoDB 7 replica set** (`rs0`) on port `27017`.  
Transactions are supported because of the replica set.

> **First time only** – wait ~10 seconds for the replica set to initialize before starting the server.

### 3. Configure environment

```bash
# Backend
cp server/.env.example server/.env
# Frontend (optional – defaults work with Vite proxy)
cp client/.env.example client/.env
```

Edit `server/.env` and update `JWT_SECRET` with a long random string.

### 4. Start development servers

```bash
# Start both frontend and backend in one terminal
npm run dev
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000 |
| Health check | http://localhost:5000/api/health |
| Projector view | http://localhost:5173/auction/display |

---

## Available Routes

### Frontend

| Path | Description |
|------|-------------|
| `/login` | Authentication page |
| `/dashboard` | Admin overview |
| `/players` | Player management |
| `/teams` | Team management |
| `/auction` | Auction control panel |
| `/auction/display` | **Projector fullscreen view** (16:9, no nav) |
| `/auction/history` | Past auction results |
| `/settings` | System configuration |

### API (Backend)

| Endpoint | Description |
|----------|-------------|
| `GET /api/health` | Health check + DB status |
| `GET /api/dashboard/stats` | Aggregated player, team, and purse metrics |
| `GET /api/players` | List all players with populated team reference |
| `GET /api/teams` | List all teams with computed spent/remaining purse |
| `GET /api/auction/status` | Current auction status (`idle` until Phase 3) |
| `GET /api/settings` | Tournament name and logo configuration |

### UI Preview Mode (Optional)

By default (`VITE_DATA_SOURCE=api`), the admin dashboard reads live data from the backend API.  
To preview the Stadium Premium dashboard UI with 8 sample teams and 24 sample players before adding real records, set in `client/.env`:

```env
VITE_DATA_SOURCE=preview
```

Preview data is strictly isolated in `client/src/preview/`, lazy-loaded only when enabled, and displays a persistent **Preview mode** banner so it is never confused with real application data.

---

## Individual commands

```bash
# Frontend only
npm run dev --workspace=client

# Backend only
npm run dev --workspace=server

# Production build
npm run build

# Stop MongoDB
docker compose down

# Destroy MongoDB data
docker compose down -v
```

---

## Design System

| Token | Value | Usage |
|-------|-------|-------|
| `background` | `#080D18` | App background |
| `bg-secondary` | `#101827` | Sidebar, panels |
| `bg-card` | `#162235` | Cards |
| `gold` | `#F5B942` | Primary accent |
| `muted` | `#94A3B8` | Secondary text |
| `success` | `#22C55E` | Sold / positive |
| `danger` | `#EF4444` | Unsold / negative |

Component classes defined in `globals.css`:
- `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.btn-ghost`
- `.card`, `.card-sm`
- `.input`, `.label`
- `.badge`, `.badge-gold`, `.badge-success`, `.badge-danger`
- `.page-title`, `.section-title`
- `.text-gradient-gold`, `.glow-gold`

---

## Development Phases

| Phase | Status | Scope |
|-------|--------|-------|
| **Phase 1** | ✅ Complete | Foundation, structure, design system, routing |
| **Phase 2** | ✅ Current | Admin Dashboard UI (Stadium Premium), read APIs, team cards, searchable/filterable player table |
| **Phase 3** | 🔜 Next | Player & Team CRUD, image uploads, live auction engine & Socket.IO events |
| **Phase 4** | 🔜 Planned | History, reports, projector animations |

---

## Notes

- The `/auction/display` route renders inside `ProjectorLayout` — a clean fullscreen layout with no admin navigation, intended for a 16:9 projector.
- File uploads are stored in `storage/` and served statically from `/storage`. They are excluded from git.
- MongoDB transactions require the replica set; `docker-compose.yml` sets this up automatically.
- Environment variables are validated at startup with Zod — a misconfigured `.env` will exit the process with a clear error.
