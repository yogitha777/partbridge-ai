# PartBridge AI — Intelligent Industrial Spare-Part Discovery Network

**PartBridge AI** helps small and medium-sized factories reduce production downtime by discovering, identifying, and requesting compatible spare parts from nearby factories, industrial dealers, and repair shops.

> **Demonstration Data Notice:** All seeded factories, supplier locations, stock levels, and requests around **Auto Nagar, Visakhapatnam, Andhra Pradesh** are **simulated** for demonstration purposes (`is_simulated=true`, `verification_status="SIMULATED_DEMO"`). Estimated downtime savings on the Analytics page are **illustrative estimates** based on explicitly stated placeholder assumptions — not verified real-world savings.

---

## Features

1. **Factory Registration & JWT Authentication** — Secure `bcrypt` password hashing (72-byte UTF-8 limit enforced), short-lived `HS256` JWT Bearer tokens held strictly in frontend memory (never `localStorage`/`sessionStorage`), and factory-scoped data access.
2. **Spare-Part Inventory Management** — Browse, filter (category, condition, scope, supplier), add, update, and delete your own factory's spare parts persisted in SQLite.
3. **AI-Assisted Spec-Based Matching (Offline Python Engine)** — Deterministic technical-specification matching via `GET /api/v1/inventory/matches?q=...` with **no paid API keys or LLM dependency**.
   - **Exact Match:** Assigned only on normalized exact part-number match (`score = 100`).
   - **Potential Match:** Compares category-specific attributes (bearings, motors, relays, pneumatic valves, seals, belts) and explicitly lists **matched**, **conflicting**, and **missing/unrecorded** specs.
   - Conflicting critical specs cap compatibility score (≤ 45) and trigger **Human Verification Required** warnings. Similar names never imply compatibility alone.
4. **Interactive Nearby Supplier Map** — Leaflet + OpenStreetMap map displaying simulated Auto Nagar supplier coordinates from SQLite, with popups and one-click filtered inventory navigation (plus graceful offline fallback).
5. **Spare-Part Request Tracking** — Create requests directly from search results or inventory, track Sent/Received requests (`Pending`, `Accepted`, `Rejected`, `Completed`), and enforce supplier-only Accept/Reject permissions.
6. **Analytics Dashboard** — Real SQLite metrics (parts listed, request counts/statuses, category breakdown, supplier activity) plus clearly labeled **illustrative** downtime savings estimates. Search match telemetry is intentionally marked unavailable until search logs are persisted.

---

## Technology Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Leaflet + OpenStreetMap
- **Backend:** Python 3.14, FastAPI, SQLAlchemy 2.0, Pydantic v2, PyJWT, bcrypt
- **Database:** SQLite (WAL mode, foreign keys enabled)
- **Matching Engine:** Offline deterministic Python engine (`backend/app/matching/engine.py`)
- **Optional AI:** `GEMINI_API_KEY` env slot left blank; core application runs 100% locally without paid API keys
- **Deployment Targets:** Vercel (frontend) + Render (backend)

---

## Architecture

See [docs/architecture.md](docs/architecture.md) for the folder layout and core design notes.

```text
partbridge-ai/
├── backend/
│   ├── app/
│   │   ├── api/v1/routes/      # auth, factories, inventory (+ /matches), requests, analytics, health
│   │   ├── core/               # config, security (bcrypt/JWT), deps (Bearer auth)
│   │   ├── db/                 # base, session (SQLite WAL/FK), init_db, seed (idempotent)
│   │   ├── matching/           # engine.py (offline deterministic spec matcher)
│   │   ├── models/             # Factory, User, InventoryItem, SparePartRequest
│   │   ├── schemas/            # Pydantic request/response schemas
│   │   └── main.py             # FastAPI app & CORS
│   ├── tests/                  # pytest suite (17 tests)
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/         # Sidebar, TopBar, Modals, Badges, Icons, Toast
│   │   ├── context/            # AuthContext (in-memory JWT)
│   │   ├── data/               # Shared UI category/condition constants
│   │   ├── pages/              # Auth, Dashboard, Inventory, FindParts, SuppliersMap, Requests, Analytics
│   │   ├── services/           # apiClient.js (FastAPI wrapper)
│   │   └── App.jsx
│   ├── vercel.json             # Vercel SPA config
│   ├── .env.example
│   └── package.json
├── docs/architecture.md
├── render.yaml                 # Render Blueprint config
└── README.md
```

---

## Local Setup & Run Commands

### 1. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```
Generate a local development JWT secret and set `JWT_SECRET=` inside `backend/.env`:
```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```
Seed the idempotent Auto Nagar simulated demo data (safe to run multiple times — 0 duplicates):
```powershell
python -m app.db.seed
```
Start the FastAPI server:
```powershell
uvicorn app.main:app --reload --port 8000
```
- **API Health:** `http://127.0.0.1:8000/health`
- **Interactive API Docs (Swagger):** `http://127.0.0.1:8000/docs`

### 2. Frontend Setup
In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
- **App URL:** `http://localhost:5173` *(Vite proxies `/api` and `/health` to `http://127.0.0.1:8000`)*

---

## Environment Variables

### Backend (`backend/.env` — never commit!)
| Variable | Purpose | Default / Example |
|---|---|---|
| `ENVIRONMENT` | `development`, `test`, or `production` | `development` |
| `DATABASE_URL` | SQLAlchemy DB URL | `sqlite:///./partbridge.db` |
| `JWT_SECRET` | Random secret (≥32 chars enforced in production) | *(generate with `secrets.token_urlsafe(48)`)* |
| `JWT_ALGORITHM` | JWT signing algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime (5–1440) | `30` |
| `CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `GEMINI_API_KEY` | Optional — leave blank for local-only mode | *(blank)* |

### Frontend (`frontend/.env` — optional locally)
| Variable | Purpose | Default / Example |
|---|---|---|
| `VITE_API_BASE_URL` | Backend API base URL (set to Render URL on Vercel) | `/api/v1` |

*(Never place private API keys or secrets in `VITE_*` variables.)*

---

## Simulated Demo Credentials (Local Demo Only)

- **Email:** `demo@vizagprecision.example`
- **Password:** `DemoPass@2026`
- **Profile:** `Vizag Precision Works` (`Block C, Auto Nagar, Visakhapatnam`, clearly marked `Simulated Demo Profile`)
- You can also click **"Fill Demo Credentials"** on the Sign In screen, or register a new factory account via the **Register Factory** tab.

---

## Testing Instructions

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```
Covers health checks, auth/bcrypt 72-byte validation, protected endpoints, owner-enforced inventory CRUD, request lifecycle privacy, idempotent seeding, exact/conflict/missing-spec matching, and analytics DB accuracy (**17 tests**).

### Frontend Production Build
```powershell
cd frontend
npm run build
```

---

## Deployment Instructions & SQLite Limitation

### Backend on Render ([render.yaml](render.yaml))
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/health`
- **Required Env Vars:** `ENVIRONMENT=production`, `JWT_SECRET` (generated strong value, ≥32 chars), `CORS_ORIGINS=https://<your-vercel-domain>` (exact origin, no trailing slash).

> **Important SQLite Persistence Warning:** Render's **free** tier uses an **ephemeral filesystem** — `partbridge.db` is wiped on redeployments or spin-down restarts. Before deploying to production, choose one of:
> 1. Attach a **Render Persistent Disk** (paid Starter plan) and set `DATABASE_URL=sqlite:////var/data/partbridge.db`.
> 2. For an ephemeral hackathon demo only, run `python -m app.db.seed` after deploy so demo data reloads cleanly.
> 3. Migrate `DATABASE_URL` to a managed PostgreSQL database for multi-user production reliability.

### Frontend on Vercel ([frontend/vercel.json](frontend/vercel.json))
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Env Var:** `VITE_API_BASE_URL=https://<your-render-api-domain>/api/v1`

---

## Development Roadmap (All 8 Phases Complete)

1. **Phase 1:** Project setup and architecture *(commit `32b4bf1`)*
2. **Phase 2:** Frontend UI and dashboards *(commit `cf0593b`)*
3. **Phase 3:** Backend, database and authentication *(commit `cc7f60c`)*
4. **Phase 4:** Inventory management and sample data *(commit `ecadd43`)*
5. **Phase 5:** AI-assisted offline spec-based matching *(commit `ecadd43`)*
6. **Phase 6:** Nearby supplier map (Leaflet + OpenStreetMap) *(commit `8416cb5`)*
7. **Phase 7:** Analytics dashboard with illustrative assumptions *(commit `8416cb5`)*
8. **Phase 8:** Final testing, security review, deployment configs & demo prep *(final)*