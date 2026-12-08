# Cricket Auction System – Architecture

## Overview
Monorepo with separate `client` (React/Vite) and `server` (Node/Express) workspaces.

## Tech Stack
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, React Router v6, Axios, Socket.IO-client, Lucide React
- **Backend**: Node.js, Express, TypeScript, Mongoose, Socket.IO, Sharp
- **Database**: MongoDB 7 (replica set via Docker Compose, enables transactions)
- **Tooling**: npm workspaces, concurrently, ESLint

## Key Design Decisions
- Replica set is mandatory for multi-document transactions during auction sales.
- File uploads (player/team images) are stored in `storage/` and processed with Sharp.
- Socket.IO is used for real-time auction state sync between admin and projector views.
- The `/auction/display` route uses a fullscreen 16:9 projector layout with no admin nav.
