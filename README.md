# StrandPath XAI

**Explainable AI-Based Aptitude-Interest Profiling and Decision Support System for Senior High School Strand Recommendation Among Grade 10 Students**

StrandPath XAI supports Grade 10 students, Registered Guidance Counselors (RGCs), and Master Administrators across **seven canonical SHS strands** (`STEM`, `ABM`, `HUMSS`, `GAS`, `TVL-ICT`, `Arts and Design`, `Sports`) using React + TypeScript + Vite, FastAPI + PostgreSQL + SQLAlchemy + Alembic, `scikit-learn` (`RandomForestClassifier`), and `shap` (`shap.TreeExplainer`).

> Full technical blueprint & specifications: [processInitial.MD](./processInitial.MD)

---

## Project Structure

```text
XIA/
├── frontend/               # React 18 + TypeScript + Vite + Tailwind + Joy UI + Recharts
├── backend/                # FastAPI + SQLAlchemy + Alembic + scikit-learn + SHAP
│   ├── app/                # API v1 endpoints, core auth/RBAC, models, schemas, services, ml/, tests/
│   ├── alembic/            # Database migrations
│   ├── datasets/           # Approved ML datasets (raw/ & processed/ are git-ignored)
│   └── ml_artifacts/       # Approved random_forest.joblib & model_metadata.json
├── database/               # PostgreSQL init & non-production dev/QA seed script
├── docker-compose.yml      # Full-stack containers (postgres, backend, frontend)
├── .env.example            # Environment variable template (copy to .env)
└── processInitial.MD       # Complete architecture, ML, API, and phase blueprint
```

---

## Prerequisites

- **Node.js** (LTS 20+ / already installed at `C:\Program Files\nodejs\`)
- **Python 3.11** (already set up inside `backend\.venv`) or **Docker Desktop** (for running with PostgreSQL)

---

## Option 1: Quick Local Start (No Docker Needed)

Open **two PowerShell terminals** in the project root (`c:\Users\drei\OneDrive\Desktop\XIA`).

### Terminal 1 — Start the Frontend (React + Vite)
```powershell
cd frontend
npm install        # only needed the first time
npm run dev
```
Open in your browser: **http://localhost:5173**

### Terminal 2 — Start the Backend API (FastAPI + SQLite Dev DB)
```powershell
cd backend

# Run database migrations
.\.venv\Scripts\alembic.exe upgrade head

# (Optional) Seed dev Admin, Counselor, 10 QA tester bots, and baseline interest questions
.\.venv\Scripts\python.exe ..\database\seeds\seed_dev.py

# Start FastAPI server with auto-reload
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```
- **Backend Health Check:** http://localhost:8000/health
- **Interactive Swagger API Docs:** http://localhost:8000/docs

> If `backend\.venv` does not exist on a fresh machine, recreate it with:
> ```powershell
> cd backend
> uv venv --python 3.11 .venv
> uv pip install --python .venv\Scripts\python.exe -r requirements.txt
> ```

---

## Option 2: Run Full Stack with Docker Compose + PostgreSQL

1. Make sure **Docker Desktop** is running.
2. Create your local `.env` file from the template (never commit `.env`):
   ```powershell
   Copy-Item .env.example .env
   ```
3. Build and start PostgreSQL, FastAPI (auto-runs `alembic upgrade head`), and the React frontend:
   ```powershell
   docker compose up --build
   ```
4. Access the services:
   - **Frontend:** http://localhost:5173
   - **Backend API Docs:** http://localhost:8000/docs
   - **PostgreSQL:** `localhost:5432`
5. Stop containers:
   ```powershell
   docker compose down
   ```

---

## Demo & Seed Accounts

### Frontend Prototype Accounts (at http://localhost:5173/login)
| Role | Username / Email | Password |
| --- | --- | --- |
| **Student** | `student.demo` (`student@strandpath.demo`) | `student123` |
| **Guidance Counselor** | `counselor.demo` (`counselor@strandpath.demo`) | `counselor123` |
| **Master Admin** | `admin.demo` (`admin@strandpath.demo`) | `admin123` |
| **10 Functional QA Bots** | `bot1.demobot` through `bot10.demobot` | `bot123` |

### Backend Seed Accounts (`database/seeds/seed_dev.py` — for `/api/v1/auth/login`)
| Role | Username | Password |
| --- | --- | --- |
| **Master Admin** | `admin` | `admin123` |
| **Guidance Counselor** | `counselor` | `counselor123` |
| **10 Functional QA Bots** | `bot1.demobot` – `bot10.demobot` | `bot123` |

> **Note:** The 10 tester bots are strictly for functional QA and workflow stress-testing. They are never used for psychometric norming or ML model training.

---

## Uploading the 100-Item Aptitude Question Bank

The Aptitude Question Bank intentionally starts empty so you can upload your official questionnaire:
1. Sign in as **Master Admin** (`admin.demo` / `admin123`).
2. Go to **Aptitude Questions** in the sidebar.
3. Click **Download Excel Template** or **Download CSV Template** for the exact validated format.
4. Upload your `.csv`, `.xlsx`, or `.xls` file (`Append` or `Replace` mode) and review the row-level validation preview before importing.

---

## Running Tests & Verification

### Frontend Checks (TypeScript, Vitest, Production Build)
```powershell
cd frontend
npm run typecheck
npm run test
npm run build
```

### Backend, Psychometrics, Random Forest & SHAP Tests (Pytest)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest app/tests -v
```

---

## Activating a Production Random Forest + SHAP Model (Phase 4)

By default, until an approved institutional training dataset is finalized, the backend runs transparently in **Prototype Fallback Mode** (`simulated_demo_rule`) and never claims fabricated model metrics.

Once you have an approved, RGC-validated labeled dataset placed in `backend/datasets/raw/` matching `backend/app/ml/feature_schema.py`, train and export the versioned model using `backend/app/ml/train.py` into `backend/ml_artifacts/`:
- `backend/ml_artifacts/random_forest.joblib`
- `backend/ml_artifacts/model_metadata.json`

FastAPI automatically detects the artifact and switches `/api/v1/recommendations/*` and `/api/v1/explanations/*` to live `RandomForestClassifier` + `shap.TreeExplainer` outputs.

---

## Troubleshooting (Windows PowerShell)

- **`npm` blocked by PowerShell Execution Policy:** Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once in PowerShell, then restart VS Code, or invoke `npm.cmd` directly.
- **Port already in use (`5173` or `8000`):** Pass a different port, e.g. `npm run dev -- --port 5174` or `uvicorn app.main:app --port 8001`.
