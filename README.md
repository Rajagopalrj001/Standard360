# Software Business Models & Growth Opportunities — MERN + TypeScript Monorepo Modular Monolith

Full-stack **MERN (MongoDB, Express, React, Node.js) + TypeScript** application structured as an **npm workspaces monorepo** with a **Modular Monolith** backend architecture, **ESLint 9** flat config, and a crisp **Light Theme** frontend.

## Monorepo Architecture

```text
workflow27/
├── eslint.config.mjs           # ESLint 9 flat config for shared, api, and web
├── packages/
│   └── shared/                 # Shared TypeScript DTOs, Zod schemas, ISO week utils, & 20 verbatim seed models
└── apps/
    ├── api/                    # Express + TypeScript + Mongoose Modular Monolith
    │   └── src/
    │       ├── config/         # Environment & MongoDB connection
    │       ├── shared/         # Error handler, async wrapper, Zod validation middleware
    │       └── modules/        # Isolated domain modules
    │           ├── models/     # Business Models CRUD + auto-seed of all 20 verbatim models/paths
    │           ├── tasks/      # Weekly & Day-wise Tasks + Deadlines + completion tracking
    │           ├── results/    # Per-model Results / Outcomes logging
    │           ├── analytics/  # Monthly & Weekly progress aggregations + model comparison
    │           └── workflow/   # Movable SDLC workflow node coordinates persistence
    └── web/                    # React + TypeScript + Vite + Tailwind CSS (Bright Light Theme)
        └── src/
            ├── api/            # Typed REST API client
            ├── components/     # Model Workspace, Create/Edit Model, Quick Task modals
            └── pages/          # Models Hub, Weekly/Daily Planner, Monthly/Weekly Analytics, Movable Workflow
```

## Prerequisites

- **Node.js** `v20+` (verified on `v22.14.0`) & **npm** `v10+`
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a **MongoDB Atlas** connection string

## How to Run This Project

### 1. Configure Environment Variables
Edit `apps/api/.env` (already created with local defaults):
```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/software_business_tracker
CORS_ORIGIN=http://localhost:5173
```
*(If using MongoDB Atlas, replace `MONGODB_URI` with your Atlas URI.)*

### 2. Install Dependencies
From the repository root (`D:\workflow27`):
```powershell
npm install
```

### 3. Build the Shared Package (First Time)
```powershell
npm run build --workspace=@app/shared
```

### 4. Start MongoDB
- **Windows Service:** Ensure the `MongoDB` service is running (`net start MongoDB` in an elevated PowerShell), **or**
- **Docker:** `docker run -d -p 27017:27017 --name mongodb mongo:7`

### 5. Run Both Backend API & Frontend Web Together
```powershell
npm run dev
```
- **Web App (Light Theme):** `http://localhost:5173`
- **API Server:** `http://localhost:4000/api/health`
- On first startup, the API automatically seeds all **20 verbatim business models & paths** into MongoDB.

### Useful Commands
| Command | Purpose |
| --- | --- |
| `npm run dev` | Run both `@app/api` and `@app/web` concurrently |
| `npm run dev:api` | Run only the Express modular monolith API |
| `npm run dev:web` | Run only the Vite React frontend |
| `npm run seed` | Manually trigger seeding of the 20 verbatim models |
| `npm run lint` | Run ESLint across all packages and apps |
| `npm run lint:fix` | Auto-fix ESLint issues |
| `npm run typecheck` | Run TypeScript typechecking across all workspaces |
| `npm run build` | Production build for `@app/shared`, `@app/api`, and `@app/web` |
