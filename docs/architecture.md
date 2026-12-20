# PartBridge AI — Phase 1 Architecture Overview

## Folder Layout

```text
partbridge-ai/
├── backend/
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── routes/
│   │   │   │   └── health.py       # /api/v1/health endpoint
│   │   │   └── router.py           # API v1 router aggregator
│   │   ├── core/
│   │   │   ├── config.py           # Env settings & Visakhapatnam default region
│   │   │   ├── security.py         # bcrypt hashing & JWT helpers (preserved)
│   │   │   └── deps.py             # Bearer auth dependency (preserved)
│   │   ├── db/
│   │   │   ├── base.py             # SQLAlchemy DeclarativeBase (preserved)
│   │   │   └── session.py          # SQLite engine, WAL/FK pragmas, get_db()
│   │   ├── models/
│   │   │   └── factory.py          # Minimal stub for Phase 1 imports (full model in Phase 3)
│   │   ├── schemas/                # Pydantic schemas (Phase 3+)
│   │   ├── services/               # Business logic services (Phase 3+)
│   │   ├── matching/               # Local spec-based matching engine (Phase 5)
│   │   └── main.py                 # FastAPI app, CORS, /health
│   ├── tests/
│   │   └── test_health.py          # Phase 1 health check tests
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/             # Reusable UI components (Phase 2+)
│   │   ├── context/                # In-memory auth context (Phase 3+)
│   │   ├── pages/                  # Route pages (Phase 2+)
│   │   ├── services/               # API client helpers (Phase 3+)
│   │   ├── utils/                  # Utility functions
│   │   ├── App.jsx                 # Phase 1 setup placeholder
│   │   ├── index.css               # Tailwind CSS entry
│   │   └── main.jsx                # React root
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   └── architecture.md
├── .env.example
├── .gitignore
└── README.md
```

## Key Architectural Decisions

1. **Local-first AI:** Core discovery and specification matching run in Python inside `backend/app/matching/` with no paid API keys required. Gemini integration is strictly optional via `GEMINI_API_KEY`.
2. **Safety-first matching:** Compatibility checks (Phase 5) compare technical specifications rather than part names alone and flag uncertain matches for human verification.
3. **Auth & token storage:** JWT Bearer tokens sent via `Authorization` headers and kept strictly in frontend memory (React state/context).
4. **Data provenance:** Future models and seeders will clearly separate simulated demo records from verified real supplier data.
5. **Dev proxy:** Vite proxies `/api` requests to `http://127.0.0.1:8000` during local development so frontend requests work without exposing backend secrets.