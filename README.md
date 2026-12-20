# PartBridge AI — Intelligent Industrial Spare-Part Discovery Network

A hackathon project that helps factories reduce production downtime by discovering, identifying, and obtaining compatible spare parts from nearby factories, industrial dealers, and repair shops.

**Sample demonstration region:** Auto Nagar, Visakhapatnam, Andhra Pradesh (later phases will use simulated factories and inventory, clearly labeled as simulated and distinguished from verified suppliers).

## Current Status: Phases 6 & 7 Complete (Supplier Map & Analytics Dashboard)

Actually implemented in Phase 1:
- Monorepo folder structure (`backend/`, `frontend/`, `docs/`)
- Root `.gitignore` and environment templates (`.env.example`, `backend/.env.example`, `frontend/.env.example`)
- Preserved backend core foundation (`config.py`, `security.py`, `deps.py`, `base.py`)
- Minimal SQLite session helper (`app/db/session.py`) and minimal `Factory` stub (`app/models/factory.py`) solely for Phase 1 import integrity (full schema and auth endpoints come in Phase 3)
- FastAPI startup entry point (`app/main.py`) with CORS and `/health` + `/api/v1/health` endpoints
- Basic backend health check tests (`backend/tests/test_health.py`)
- React + Vite + Tailwind CSS frontend MVP with Dashboard, Inventory, Find Spare Parts, and Requests screens (simulated Auto Nagar session data; ready for Phase 3–6 backend integration)
- Architecture notes in `docs/architecture.md`

Not implemented yet:
- Auth API (`/api/v1/auth/register`, `/login`, `/me`), SQLite models (`Factory`, `User`, `InventoryItem`, `SparePartRequest`), owner-enforced CRUD, idempotent Auto Nagar seed (`python -m app.db.seed`), and Login/Register UI with in-memory JWT storage (complete)
- Spare-part inventory CRUD and Auto Nagar sample data with structured specs, conflict & missing-spec examples (complete)
- Offline deterministic Python technical-specification matching engine (`GET /api/v1/inventory/matches`) with exact/potential classification and Human Verification Required warnings (complete)
- Leaflet + OpenStreetMap supplier map with simulated Auto Nagar coordinates, popups, and inventory filtering (complete)
- Analytics dashboard backed by `GET /api/v1/analytics/summary` with explicit illustrative savings assumptions (complete)
- Deployment configuration and final demo preparation (Phase 8)

## Development Roadmap (8 Phases)

1. **Phase 1: Project setup and architecture** *(complete)*
2. **Phase 2: Frontend UI and dashboards** *(complete — simulated session data)*
3. **Phase 3: Backend, database and authentication** *(complete — FastAPI, SQLite, JWT auth & React integration)*
4. **Phase 4: Inventory management and sample data** *(complete — 16 Auto Nagar simulated parts incl. conflict & missing-spec cases)*
5. **Phase 5: AI-powered search and matching** *(complete — deterministic offline Python spec matcher via `GET /api/v1/inventory/matches`)*
6. **Phase 6: Supplier discovery and request tracking** *(complete — Leaflet + OpenStreetMap Auto Nagar map + filtered inventory navigation)*
7. **Phase 7: Analytics dashboard** *(complete — live SQLite metrics & clearly labeled illustrative downtime estimates)*
8. **Phase 8: Testing, deployment and demo preparation** *(pending)*

## Tech Stack

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Python + FastAPI + SQLAlchemy 2.0
- **Database:** SQLite (local-first; WAL mode and foreign keys configured)
- **Matching:** Python-based local matching engine (planned Phase 5)
- **Optional AI:** Gemini API (disabled by default; core app works without paid API keys)
- **Maps:** Leaflet + OpenStreetMap (planned Phase 6)
- **Auth:** JWT Bearer tokens via `Authorization` headers, stored in frontend memory only
- **Planned Deployment:** Vercel (frontend) + Render (backend)

## Local Setup

### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Generate a local JWT_SECRET and set it inside backend/.env:
python -c "import secrets; print(secrets.token_urlsafe(48))"
uvicorn app.main:app --reload --port 8000
```
- Health check: `http://127.0.0.1:8000/health`
- API docs: `http://127.0.0.1:8000/docs`

### Backend Tests
```powershell
cd backend
pytest -v
```

### Frontend
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
- App URL: `http://localhost:5173`

## Security & Safety Principles

- Never commit `.env` files, API secrets, or database files (`*.db`).
- Keep JWT access tokens strictly in frontend memory (never `localStorage`/`sessionStorage`).
- Core functionality must work without paid API keys.
- Never claim part compatibility from similar names alone; uncertain matches must be flagged for human verification.
- Clearly label simulated demo data versus verified supplier information.