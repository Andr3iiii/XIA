# StrandPath XAI — Master System Process, Architecture & Development Blueprint (`processInitial.MD`)

**Project Title:** Development of an Explainable AI-Based Aptitude-Interest Profiling and Decision Support System for Senior High School Strand Recommendation Among Grade 10 Students  
**System Name:** StrandPath XAI  
**Document Version:** v3.0 — Complete System Blueprint Revision (Architecture, Random Forest, SHAP, Folder Structure, API & Five-Phase Roadmap)  
**Document Role:** Primary Architecture, Machine Learning, Database, API, Security & Development Blueprint  
**Current Workspace Status:** Phase 1 React + TypeScript + Vite Frontend Prototype Implemented (`frontend/`); Backend (`backend/`), Database (`database/`), ML Pipeline (`backend/app/ml/`), and Docker Stack Pending Blueprint Approval

---

## 1. Project Overview & Core Design Principles

**StrandPath XAI** is an Explainable AI-based decision support system designed to assist Grade 10 students, Registered Guidance Counselors (RGCs), and Master Administrators in identifying suitable Senior High School (SHS) strands.

The platform analyzes **four major student-profile components**:
1. **Academic Performance** (7 official Grade 10 subjects, strictly read-only for students)
2. **Aptitude Assessment** (independent 6-domain objective reasoning module)
3. **Career Interest Assessment** (independent 7-domain 5-point Likert module)
4. **Physical and Athletic Context** (validated, consented physical/athletic engagement indicators)

Using these inputs, the production AI engine generates ranked recommendations across **seven canonical Senior High School strand classes**:

| # | Canonical Strand Class | Track |
| :---: | --- | --- |
| 1 | **STEM** (Science, Technology, Engineering, and Mathematics) | Academic Track |
| 2 | **ABM** (Accountancy, Business, and Management) | Academic Track |
| 3 | **HUMSS** (Humanities and Social Sciences) | Academic Track |
| 4 | **GAS** (General Academic Strand) | Academic Track |
| 5 | **TVL-ICT** (Technical-Vocational-Livelihood — Information and Communications Technology) | TVL Track |
| 6 | **Arts and Design** | Arts and Design Track |
| 7 | **Sports** | Sports Track |

The system highlights the student's **Top 3 Recommended Strands** alongside human-readable explanations of the factors influencing each class output, while allowing exploration of all seven ranked classes.

### Core Design Principles
1. **Decision Support, Never Automation:** StrandPath XAI supports student exploration and guidance counseling; it must never automatically assign or force a student into any SHS strand.
2. **Mandatory Human-in-the-Loop Governance:** A Registered Guidance Counselor (RGC) must review and approve official recommendation reports before they are released to students.
3. **Capability + Interest Balance:** Recommendations must jointly evaluate measured academic/aptitude capabilities, career interests, and applicable physical/athletic indicators.
4. **Understandable Explainability:** Every recommendation must provide transparent, feature-level explanations powered by `shap.TreeExplainer` in production.
5. **Alternative Strand Exploration:** Students must be able to inspect their Top 3 strands and compare alternative strands rather than seeing a single opaque verdict.
6. **Strict Anti-Leakage Separation:** College and career pathway preferences remain available for counselor context and discussion, but must **never** enter the Random Forest model feature vector.
7. **Academic Record Integrity:** Official Grade 10 academic records remain strictly read-only for students.
8. **Student Privacy & Data Protection:** Student records must be protected through backend RBAC, row-level ownership checks, audit logging, and data minimization.
9. **Responsible Presentation of Predictions:** Never present an AI class probability or recommendation score as a guarantee or percentage probability of future academic success.

---

## 2. Technology Stack & Mandatory ML/XAI Library Rules

### 2.1 Approved Full-Stack Architecture

| Layer | Technologies & Constraints |
| --- | --- |
| **Frontend** | React 18, Vite 6, **TypeScript** (preserving existing configured `tsconfig*.json` & `vite.config.ts`), React Router v6, Axios (`src/services/api.ts`), Tailwind CSS, MUI Joy UI, React Hook Form + Zod, Recharts, Lucide React, SheetJS (`xlsx`), Vitest. **No TanStack / React Query dependencies.** |
| **Backend (Phase 2+)** | Python 3.11+, FastAPI, Uvicorn, PostgreSQL, SQLAlchemy 2.x, Pydantic v2, Alembic (database migrations). |
| **Machine Learning (Phase 4)** | `scikit-learn` (`sklearn.ensemble.RandomForestClassifier`), `pandas`, `numpy`, `joblib`, plus official `scikit-learn` preprocessing, splitting, evaluation, and probability calibration utilities. |
| **Explainable AI (Phase 4)** | `shap` (`shap.TreeExplainer`). |
| **Deployment & Environment** | Docker & Docker Compose (`frontend`, `backend`, `postgres`), `.env` secrets management (never committed). |

### 2.2 Mandatory ML/XAI Library Rule (No Custom Scratch Algorithms)
- **Do NOT implement Random Forest from scratch.** Do not manually code decision-tree splitting, bootstrap sampling, feature subsampling, ensemble voting, or Random Forest prediction logic.
- **Do NOT implement SHAP from scratch.** Do not manually program Shapley value approximation or tree-path attribution algorithms.
- Use official Python libraries (`scikit-learn` and `shap`) exclusively for training, inference, and attribution. Engineering effort must focus on valid data preparation, leak-free feature engineering, reproducible model training and evaluation, FastAPI integration, plain-language explanation translation, and clear React visualization.

---

## 3. Project File & Folder Structure

### 3.1 Target Monorepo Architecture (Reconciled with Existing Workspace)

> **Workspace Reconciliation Note:** Inspection of `c:\Users\drei\OneDrive\Desktop\XIA` confirms that `frontend/` is already scaffolded and working in **TypeScript** (`src/app/App.tsx`, `src/main.tsx`, `vite.config.ts`, `src/context/`, `src/layouts/`, `src/pages/`, `src/services/`, `src/types/`, `src/utils/`). Per Structure Rule #7, existing valid TypeScript files and Vite configuration are **preserved and evolved in place** rather than duplicated or downgraded to `.jsx`. During Phase 2 scaffolding, `processInitial.MD` may be mirrored or moved to `docs/processInitial.MD` alongside companion technical docs.

```text
strandpath-xai/
│
├── frontend/                              # Existing React + TypeScript + Vite app (preserved)
│   ├── public/
│   ├── src/
│   │   ├── app/                           # App root & providers (App.tsx, AppProviders.tsx)
│   │   ├── assets/                        # Static images/icons (created when needed)
│   │   ├── components/
│   │   │   ├── common/                    # PrototypeNotice, shared banners/wrappers
│   │   │   ├── charts/                    # StudentProfileCharts, PsychometricAnalyticsView
│   │   │   ├── forms/                     # Shared validated form controls (Phase 1 alignment/Phase 2)
│   │   │   ├── layout/                    # PortalShell (sidebar, topbar, notifications bell)
│   │   │   ├── recommendation/            # Explainability panel & printable Report modal
│   │   │   ├── tables/                    # Shared filterable/paginated tables (Phase 2)
│   │   │   └── ui/                        # ConfirmDialog, EmptyState, PageHeader, SectionCard, StatCard, StatusBadge
│   │   ├── layouts/                       # AuthLayout, StudentLayout, CounselorLayout, AdminLayout
│   │   ├── pages/
│   │   │   ├── auth/                      # LoginPage, UnauthorizedPage
│   │   │   ├── student/                   # Dashboard, Profile (w/ Academic Record & Pathways), AptitudeAssessment,
│   │   │   │                              # CareerInterestAssessment (independent), AssessmentHistory, Settings
│   │   │   ├── counselor/                 # Dashboard, StudentDirectory, StudentDetail, StudentAssessments,
│   │   │   │                              # RecommendationResults, CounselingReviews, Analytics, Reports, Settings
│   │   │   ├── admin/                     # Dashboard, UserManagement, Students, Counselors, AssessmentsOverview,
│   │   │   │                              # AptitudeQuestions, InterestQuestions, BotTester, StrandFramework,
│   │   │   │                              # PsychometricAnalytics, RecommendationAnalytics, SystemActivity, Settings
│   │   │   └── shared/                    # Shared error/status pages when needed
│   │   ├── features/                      # Domain-scoped feature modules introduced as backend APIs wire in:
│   │   │   ├── profile/
│   │   │   ├── aptitude/
│   │   │   ├── career-interest/
│   │   │   ├── recommendations/
│   │   │   ├── explainability/
│   │   │   ├── counseling/
│   │   │   ├── analytics/
│   │   │   ├── notifications/
│   │   │   └── question-bank/
│   │   ├── services/                      # api.ts (central Axios client) + Phase 1 demo/ services (replaced in Phase 2)
│   │   ├── hooks/                         # useCurrentStudent.ts and domain hooks
│   │   ├── context/                       # AuthContext, NotificationContext, ThemeContext, DemoDataContext (Phase 1)
│   │   ├── routes/                        # AppRouter, ProtectedRoute, RoleRoute
│   │   ├── data/                          # Canonical constants (strands, pathways) & Phase 1 demo/bot seeds
│   │   ├── styles/                        # index.css, theme.ts (Light mode Crimson/Gray/White + Amber)
│   │   ├── types/                         # auth, student, assessment, recommendation, analytics TypeScript contracts
│   │   ├── utils/                         # scoring/, recommendations/ (Phase 1 demo), import/, analytics/, testing/, __tests__/
│   │   ├── main.tsx
│   │   └── vite-env.d.ts
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── backend/                               # Phase 2+ Python FastAPI & ML Backend
│   ├── app/
│   │   ├── main.py                        # FastAPI app bootstrap, CORS, middleware, router mounting ONLY
│   │   ├── api/
│   │   │   ├── dependencies.py            # DB session, current user, RBAC & row-level scope dependencies
│   │   │   └── v1/
│   │   │       ├── router.py              # Aggregated /api/v1 router
│   │   │       └── endpoints/
│   │   │           ├── auth.py
│   │   │           ├── students.py
│   │   │           ├── counselors.py
│   │   │           ├── assessments.py
│   │   │           ├── questions.py
│   │   │           ├── recommendations.py
│   │   │           ├── explanations.py
│   │   │           ├── reports.py
│   │   │           ├── notifications.py
│   │   │           ├── analytics.py
│   │   │           └── admin.py
│   │   ├── core/
│   │   │   ├── config.py                  # Pydantic BaseSettings from environment variables
│   │   │   ├── security.py                # Password hashing (Argon2/bcrypt), JWT/session utilities
│   │   │   └── permissions.py             # Server-enforced RBAC & cohort/ownership policies
│   │   ├── models/                        # SQLAlchemy ORM models
│   │   ├── schemas/                       # Pydantic v2 request/response schemas
│   │   ├── repositories/                  # Database query & persistence layer
│   │   ├── services/                      # Modular business logic services
│   │   │   ├── student_service.py
│   │   │   ├── academic_service.py
│   │   │   ├── assessment_service.py
│   │   │   ├── aptitude_service.py
│   │   │   ├── interest_service.py
│   │   │   ├── athletic_service.py
│   │   │   ├── question_bank_service.py
│   │   │   ├── recommendation_service.py
│   │   │   ├── explanation_service.py
│   │   │   ├── report_service.py
│   │   │   └── analytics_service.py
│   │   ├── ml/                            # Phase 4 scikit-learn & SHAP modules (Python only)
│   │   │   ├── __init__.py
│   │   │   ├── feature_schema.py          # Single source of truth for feature order, types, bounds
│   │   │   ├── preprocessing.py           # Leak-free scikit-learn ColumnTransformer / imputer pipeline
│   │   │   ├── train.py                   # StratifiedGroupKFold CV, hyperparameter tuning, RandomForestClassifier fit
│   │   │   ├── calibration.py             # Probability calibration evaluation & CalibratedClassifierCV
│   │   │   ├── evaluate.py                # Accuracy, Precision/Recall/F1, Macro F1, Top-3 Accuracy, Confusion Matrix
│   │   │   ├── predict.py                 # 7-class inference & deterministic Top-3 ranking
│   │   │   ├── explain.py                 # shap.TreeExplainer multiclass extraction -> ExplanationFactor[]
│   │   │   └── model_loader.py            # Versioned joblib artifact & metadata loader
│   │   ├── utils/                         # CSV/Excel parsing, validation, audit helpers
│   │   └── tests/                         # Pytest unit, API, RBAC, ML, SHAP, and integration tests
│   ├── ml_artifacts/
│   │   ├── random_forest.joblib           # Approved trained scikit-learn pipeline artifact (Phase 4)
│   │   └── model_metadata.json            # Model version, feature schema hash, class order, metrics
│   ├── datasets/
│   │   ├── raw/                           # Git-ignored approved raw research/training data
│   │   ├── processed/                     # Git-ignored validated feature matrices
│   │   └── README.md                      # Dataset provenance, governance & privacy rules
│   ├── alembic/                           # Database schema migration scripts
│   ├── requirements.txt
│   └── Dockerfile
│
├── database/
│   ├── init/                              # Optional PostgreSQL initialization SQL scripts
│   ├── seeds/                             # Non-sensitive dev/QA seeds (demo users, 10 tester bots)
│   └── README.md
│
├── docs/
│   ├── processInitial.MD                  # Master blueprint (mirrored/canonicalized from root in Phase 2)
│   ├── system-architecture.md
│   ├── database-design.md
│   ├── api-documentation.md
│   ├── ml-architecture.md
│   └── development-phases.md
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

### 3.2 Folder Responsibilities
- **`frontend/`**: Role-specific React user interfaces, assessments, profiles, Recharts recommendation & SHAP visualizations, printable official reports, notifications, and Axios API integration. Contains zero production ML/SHAP logic and zero database credentials.
- **`backend/`**: FastAPI REST endpoints, authentication, server-enforced RBAC, input validation, business services, database repositories, psychometric analytics, report approval/release workflows, and persistent audit logging.
- **`backend/app/ml/`**: All Python machine-learning and explainability code—canonical feature schema, preprocessing pipelines, Random Forest training, probability calibration, evaluation metrics, inference, `shap.TreeExplainer` attribution, and versioned model loading.
- **`backend/ml_artifacts/`**: Stores approved, versioned serialized model pipelines (`random_forest.joblib`) and provenance metadata (`model_metadata.json`).
- **`backend/datasets/`**: Separates `raw/` and `processed/` datasets with strict `.gitignore` rules so confidential student records, private datasets, and credentials are never committed to source control.
- **`database/`**: Initialization scripts and explicitly labeled non-production QA seed scripts (including the 10 functional tester bots).
- **`docs/`**: Master development blueprint and companion architecture, schema, API, ML, and phase documentation.

### 3.3 Mandatory Structure Rules
1. Never put all backend business logic inside `backend/app/main.py`.
2. Never put production Random Forest or SHAP algorithms inside React components.
3. The frontend must never directly read `.joblib` model artifacts or database credentials.
4. Keep all ML prediction and SHAP explanation logic exclusively inside Python (`backend/app/ml/`).
5. Enforce a single shared `feature_schema.py` between training and inference to eliminate train-serve skew.
6. Avoid creating empty placeholder folders or dead files ahead of their phase.
7. Reuse existing valid frontend TypeScript files and Vite configurations rather than duplicating them.
8. Keep directory additions strictly aligned with the five development phases.

---

## 4. User Roles, Permissions & Unified Access Control

The platform preserves three distinct roles accessed through **one unified login page (`/login`)** with **no manual role selector**. The authentication service verifies credentials, resolves the assigned role, redirects the user to the appropriate portal, and enforces permissions on every action.

| Module / Capability | Student | Registered Guidance Counselor (RGC) | Master Administrator |
| --- | :---: | :---: | :---: |
| Unified Login, Automatic Role Redirect & Logout | Yes | Yes | Yes |
| Personal Statistical Dashboard | Yes (Own) | — | — |
| Personal Profile (Editable Contact/Bio & Athletic Context) | Yes (Own) | Read-Only (Assigned) | Read-Only |
| Official Academic Records (7 Subjects + GWA) | Read-Only (Own) | Read-Only (Assigned) | Overview / Import |
| College & Career Pathway Preferences | Yes (Own) | Read-Only (Reference) | Read-Only |
| Independent Aptitude Assessment (Take / Save / Resume / Retake) | Yes (Own) | View Results | Manage Question Bank |
| Independent Career Interest Assessment (Take / Save / Resume / Retake) | Yes (Own) | View Results | Manage Question Bank |
| Immutable Assessment History | Yes (Own) | Yes (Assigned) | Audit Overview |
| Personal Recommendations & Top-3 SHAP Factors | Summary / Released | Full Interactive Panel (All 7) | Aggregate Analytics |
| Official Reports & Notifications Bell (View / Print) | Yes (Own Released) | Release Individual & Validated Bulk | Audit Logs |
| Counseling Notes & Follow-Up Status | View Permitted Released Notes | Full Create / Update | Read-Only |
| Student Directory & Individual Student Profiles | Blocked | Yes (Permitted Cohort) | Yes |
| Cohort & Psychometric Analytics | Blocked | Yes | Yes |
| Export Permitted Reports (CSV / Print) | Blocked | Yes | — |
| User & Demo Account Management (CRUD, Activate/Deactivate) | Blocked | Blocked | Yes |
| Question Bank CRUD & CSV/Excel Upload (Aptitude & Interest) | Blocked | Blocked | Yes |
| Run 10 Student Tester Bots (Functional QA Only) | Blocked | Blocked | Yes |
| System Activity / Audit Logs & System Settings | Own Settings | Own Settings | Full System |

> **Security Boundary Rule:** Phase 1 frontend route guards (`ProtectedRoute`, `RoleRoute`, `/unauthorized`) are UI/UX safeguards only. Real authentication, password hashing, session/token validation, RBAC middleware, and row-level ownership checks MUST be enforced server-side in FastAPI during Phase 2.

---

## 5. Student Profile & Academic Data

### 5.1 Official Academic Subjects (0–100 Scale, Read-Only for Students)
1. **Mathematics**
2. **Science**
3. **English**
4. **ICT**
5. **Filipino**
6. **Social Studies**
7. **TLE — Entrepreneurship and Applied Skills**

**General Weighted Average (GWA):**
$$\text{GWA} = \text{round}\left(\frac{1}{7}\sum_{j=1}^{7} \text{FinalGrade}_j,\; 2\right)$$

### 5.2 Strict Separation of Academic Achievement vs. Academic Balance
- **Academic Achievement (`academic_gwa`):** Measures overall scholastic performance level across the seven subjects.
- **Academic Balance (`academic_balance_std`):** Measures how evenly grades are distributed across subjects, using the population standard deviation $\sigma$ of the seven subject grades (lower $\sigma$ = more uniform grades; higher $\sigma$ = sharper subject peaks/valleys).
- **Mandatory Safeguard Against Misinterpretation:** A student scoring `76` across all 7 subjects has $\sigma = 0$ (perfectly uniform dispersion) yet **low academic achievement**. Therefore:
  1. Never define or label academic balance in a way that interprets uniformly low grades as strong academic performance.
  2. Always store, compute, and display GWA and academic dispersion as separate variables.
  3. Validate `academic_balance_std` empirically via feature ablation during Phase 3/4 before deciding whether to retain it in the production Random Forest schema.

---

## 6. College & Career Pathway Preferences (Strict Anti-Leakage Rule)

Students may select multiple areas of curiosity, optionally mark a primary pathway, explicitly select **Undecided** without being forced into a choice, update preferences at any time, and add a personal reflection note.

- **Permitted Uses:** Student profile display, Guidance Counselor consultation preparation, contextual discussion prompts, and counseling notes.
- **CRITICAL ANTI-LEAKAGE PROHIBITION:** The following fields must **NEVER** enter the Random Forest input feature vector:
  - Preferred college course(s)
  - Desired career(s)
  - Student-selected primary pathway or `is_undecided` flag
  - Previously declared or preferred SHS strand
  - Counselor notes or prior recommendation outcomes

Excluding pathway preferences guarantees that the ML model evaluates academic achievement, aptitude, career interest, and validated physical/athletic context independently rather than echoing circular self-declared targets.

---

## 7. Independent Aptitude Assessment Module

The Aptitude Assessment is a standalone objective testing module covering **six canonical aptitude domains**:
1. **Numerical Reasoning**
2. **Logical Reasoning**
3. **Verbal Reasoning**
4. **Analytical Reasoning**
5. **Scientific Reasoning**
6. **Technical Aptitude**

**Percentage-Based Domain Score Formula:**
$$\text{Domain Score}_d = \text{round}\left(\frac{\text{Correct Answers in Domain } d}{\text{Total Valid Active Questions in Domain } d} \times 100,\; 2\right)$$

### 7.1 Required Student Capabilities
- *Before You Begin* orientation and assessment instructions (showing domain coverage and item counts)
- Question numbering and interactive question navigator (Previous / Next / Jump-to-item)
- Save draft progress and resume incomplete attempts across sessions
- Pre-submission Review screen showing answered vs. unanswered items
- Explicit Submission Confirmation dialog
- Automatic scoring upon submission and Completion screen
- Controlled retake capability preserving all prior attempts and timestamps in Assessment History

### 7.2 Question Bank Management & 100-Item CSV/Excel Bulk Upload
- **Documented Domain Blueprint:** Do **not** assume equal question counts across the 6 domains unless formally approved. The institutional assessment blueprint must explicitly specify target counts per domain for the 100-item exam (e.g., an approved allocation such as `17 / 17 / 17 / 17 / 16 / 16` or an SME-weighted blueprint) and verify active coverage prior to exam activation.
- **Supported Admin Operations:** Manual create, manual edit, delete, CSV upload (`.csv`), Excel upload (`.xlsx`, `.xls`), Append mode, Replace mode, formatted template download, pre-import Upload Preview, and row-level Validation Report.
- **Mandatory Upload Validation Checks:**
  1. Required columns present (`Aptitude Domain`, `Question Prompt`, `Choice A–D`, `Correct Answer`; `Question ID` optional)
  2. Valid canonical domain assignment (normalized against the 6 canonical domains)
  3. Non-empty question text
  4. Four non-empty, distinct answer options (`A`, `B`, `C`, `D`)
  5. Valid correct answer key (`A`–`D`)
  6. Duplicate detection (duplicate question IDs or normalized duplicate prompts within the upload or existing active bank)
  7. Invalid or missing values reported with exact row numbers before import confirmation

---

## 8. Independent Career Interest Assessment Module

The Career Interest Assessment is **strictly independent** from the Aptitude Assessment, with its own question bank, instructions, assessment UI, save/resume draft state, completion status, scoring service, results summary, and immutable assessment history. Career interest scores must never be silently auto-filled by the Aptitude Assessment.

### 8.1 Seven Canonical Career Interest Domains
1. **Science and Research**
2. **Technology and Computing**
3. **Business and Entrepreneurship**
4. **Social and Helping**
5. **Communication and Language**
6. **Creative Arts and Design**
7. **Practical and Hands-on**

### 8.2 Response Scale & Normalization
Five-point Likert scale:
- `1` — Not Interested
- `2` — Slightly Interested
- `3` — Moderately Interested
- `4` — Interested
- `5` — Very Interested

**Normalized Domain Score (`0–100`):**
$$\text{Interest Score}_k = \text{round}\left(\frac{\bar{r}_k - 1}{4} \times 100,\; 2\right)$$
where $\bar{r}_k$ is the mean Likert response across all valid active items belonging to domain $k$.

### 8.3 Documented Subscales Governance
If the Random Forest model requires finer-grained interest indicators—specifically:
- **Teamwork and Coaching** (subset of `Social and Helping` / athletic collaboration items)
- **Practical and Kinesthetic Activities** (subset of `Practical and Hands-on` items)
- **Creative Craft** (subset of `Creative Arts and Design` items)
- **Communication and Storytelling** (subset of `Communication and Language` items)

each subscale must be explicitly defined in the Career Interest Question Bank with documented item mappings and computed deterministically from student responses. **Never introduce hidden or undocumented features lacking explicit assessment items.**

---

## 9. Physical & Athletic Context

Physical and athletic context provides legitimate, domain-relevant evidence for the **Sports** track without distorting recommendations for academic or technical strands.

### 9.1 Permitted Measurable Indicators
Only appropriate, consented, research-relevant, and clearly defined indicators may be collected:
1. **Athletic Participation (`athletic_participation_level`):** Ordinal scale (`0` = None, `1` = Recreational/Intramural, `2` = School Varsity/Club, `3` = Division/Regional/National Competition) verified via student self-report + school co-curricular record where available.
2. **Physical Engagement Frequency (`physical_engagement_score`):** Normalized `0–100` score derived from documented weekly physical training / active movement participation items.
3. **Relevant School PE / Performance Indicator (`pe_performance_grade`):** Optional official Grade 10 Physical Education / Health performance rating (`0–100`), read-only if sourced from registrar records.
4. **Practical & Kinesthetic Interest (`sub_practical_kinesthetic`):** Derived from documented Career Interest subscale items (`0–100`).
5. **Team Participation & Coaching Orientation (`sub_teamwork_coaching`):** Derived from documented team-activity/coaching interest or participation items (`0–100`).

### 9.2 Ethical, Fairness & Missing-Value Safeguards
- **No Invented Medical/Biometric Traits:** Do **not** fabricate or collect unauthorized medical diagnoses, body-mass metrics, or intrusive biometric variables.
- **Non-Penalty Safeguard for Non-Sports Strands:** Low or zero athletic participation must **never** be interpreted as a deficit or barrier to STEM, ABM, HUMSS, GAS, TVL-ICT, or Arts and Design. During Phase 4 evaluation and SHAP auditing, verify that zero athletic participation does not systematically penalize non-Sports strands.
- **Missing-Value & Availability Policy:** Track feature availability explicitly (`physical_context_completed` flag for workflow completeness, not as a predictive shortcut). If optional PE/athletic fields are unavailable in historical datasets, handle missingness strictly inside scikit-learn training-fold imputers (e.g., `SimpleImputer(strategy="median")` + documented missingness audit) and document availability rates in `model_metadata.json`.

---

## 10. Random Forest Machine-Learning Model (`scikit-learn`)

The primary production recommendation algorithm is **`sklearn.ensemble.RandomForestClassifier`** (implemented strictly via official `scikit-learn` libraries—never from scratch).

### 10.1 Official Candidate Feature Schema

Every model input feature is governed by `backend/app/ml/feature_schema.py` (single source of truth for training and inference):

| Feature Group | Feature Name (`feature_key`) | Data Type | Measurement Scale | Documented Source | Preprocessing Rule | Justification for Inclusion |
| --- | --- | --- | --- | --- | --- | --- |
| **Academic (7)** | `grade_math` | `float` | `0–100` | Official Registrar Record | Range validate `[0, 100]`; fold-scoped median impute if missing | Core quantitative achievement for STEM/ABM/TVL-ICT |
| **Academic** | `grade_science` | `float` | `0–100` | Official Registrar Record | Range validate `[0, 100]`; fold-scoped median impute | Scientific inquiry foundation for STEM/Sports |
| **Academic** | `grade_english` | `float` | `0–100` | Official Registrar Record | Range validate `[0, 100]`; fold-scoped median impute | Verbal/written proficiency for HUMSS/ABM/GAS |
| **Academic** | `grade_ict` | `float` | `0–100` | Official Registrar Record | Range validate `[0, 100]`; fold-scoped median impute | Computing proficiency for TVL-ICT/STEM |
| **Academic** | `grade_filipino` | `float` | `0–100` | Official Registrar Record | Range validate `[0, 100]`; fold-scoped median impute | Linguistic/cultural literacy for HUMSS/Arts and Design |
| **Academic** | `grade_social_studies` | `float` | `0–100` | Official Registrar Record | Range validate `[0, 100]`; fold-scoped median impute | Civic/social analytical base for HUMSS/GAS |
| **Academic** | `grade_tle` | `float` | `0–100` | Official Registrar Record | Range validate `[0, 100]`; fold-scoped median impute | Applied entrepreneurial/practical skills for ABM/TVL-ICT |
| **Academic (Derived)** | `academic_gwa` | `float` | `0–100` | Academic Processing Service | Deterministic mean of 7 valid grades | Captures overall scholastic achievement level |
| **Academic (Optional)** | `academic_balance_std` | `float` | `≥ 0` ($\sigma$) | Academic Processing Service | Population SD of 7 grades; **include only if empirically validated in Phase 4** | Distinguishes specialist vs. generalist academic profiles (GAS vs. specialized tracks) without conflating low grades as strength |
| **Aptitude (6)** | `apt_numerical` | `float` | `0–100` (%) | Aptitude Scoring Service | Deterministic `(correct/total)*100`; required complete | Objective quantitative reasoning |
| **Aptitude** | `apt_logical` | `float` | `0–100` (%) | Aptitude Scoring Service | Deterministic `(correct/total)*100`; required complete | Deductive & structured reasoning |
| **Aptitude** | `apt_verbal` | `float` | `0–100` (%) | Aptitude Scoring Service | Deterministic `(correct/total)*100`; required complete | Reading comprehension & verbal analysis |
| **Aptitude** | `apt_analytical` | `float` | `0–100` (%) | Aptitude Scoring Service | Deterministic `(correct/total)*100`; required complete | Data interpretation & multi-step breakdown |
| **Aptitude** | `apt_scientific` | `float` | `0–100` (%) | Aptitude Scoring Service | Deterministic `(correct/total)*100`; required complete | Experimental & scientific reasoning |
| **Aptitude** | `apt_technical` | `float` | `0–100` (%) | Aptitude Scoring Service | Deterministic `(correct/total)*100`; required complete | Systems, spatial & technical troubleshooting |
| **Interest (7)** | `int_science_research` | `float` | `0–100` | Career Interest Scoring Service | `((mean - 1)/4)*100`; required complete | Intrinsic motivation toward scientific inquiry |
| **Interest** | `int_tech_computing` | `float` | `0–100` | Career Interest Scoring Service | `((mean - 1)/4)*100`; required complete | Intrinsic motivation toward software/ICT systems |
| **Interest** | `int_business_entrep` | `float` | `0–100` | Career Interest Scoring Service | `((mean - 1)/4)*100`; required complete | Intrinsic motivation toward finance/management |
| **Interest** | `int_social_helping` | `float` | `0–100` | Career Interest Scoring Service | `((mean - 1)/4)*100`; required complete | Motivation toward community/human services |
| **Interest** | `int_comm_language` | `float` | `0–100` | Career Interest Scoring Service | `((mean - 1)/4)*100`; required complete | Motivation toward writing/media/law/communication |
| **Interest** | `int_creative_arts` | `float` | `0–100` | Career Interest Scoring Service | `((mean - 1)/4)*100`; required complete | Motivation toward visual/performing arts & design |
| **Interest** | `int_practical_handson` | `float` | `0–100` | Career Interest Scoring Service | `((mean - 1)/4)*100`; required complete | Motivation toward applied/hands-on/kinesthetic work |
| **Interest Subscales (Optional)** | `sub_teamwork_coaching`, `sub_practical_kinesthetic`, `sub_creative_craft`, `sub_comm_storytelling` | `float` | `0–100` | Career Interest Scoring Service | Enabled **only** when mapped to documented questionnaire items | Provides finer discrimination for Sports, Arts and Design, and HUMSS |
| **Physical & Athletic** | `athletic_participation_level` | `int` | `0–3` (Ordinal) | Physical & Athletic Feature Service | Validate `{0,1,2,3}`; fold-scoped impute if missing | Documented competitive/recreational athletic engagement for Sports |
| **Physical & Athletic** | `physical_engagement_score` | `float` | `0–100` | Physical & Athletic Feature Service | Range validate `[0, 100]`; fold-scoped median impute | Regular physical training/movement activity indicator for Sports |
| **Physical & Athletic (Optional)** | `pe_performance_grade` | `float` | `0–100` | Official Registrar Record (PE) | Range validate `[0, 100]`; fold-scoped median impute; enabled if institutional data available | Objective PE performance context for Sports |

**Explicitly Excluded Fields (Prohibited from Model Inputs):**
- Identifiers (`user_id`, `student_id`, `student_number`, `full_name`, `email`, `section`, `adviser`)
- Unapproved demographic attributes (age, gender, address, guardian occupation/income)
- College & career pathway preferences (`selected_pathways`, `primary_pathway`, `is_undecided`, `reflection_note`)
- Counselor notes, consultation statuses, and historical recommendation outcomes

### 10.2 Target Labels & Training-Data Governance
- **Target Variable (`y`):** 7 mutually exclusive classes: `["STEM", "ABM", "HUMSS", "GAS", "TVL-ICT", "Arts and Design", "Sports"]`.
- **Label Provenance:** Ground-truth labels must originate from an approved, documented source (e.g., panel-validated RGC recommendations, audited historical guidance records, or a formally approved research dataset). Never blindly treat a student's actual enrolled strand as the objectively optimal label (enrollment is often confounded by school track availability, peer influence, or family pressure).
- **Strict Separation of QA Bots & Evaluation Respondents from ML Training Data:**
  - The **10 student tester bots** (`bot1.demobot`–`bot10.demobot`) are functional QA data only—never training or validation records.
  - The thesis study's **60 research evaluation respondents** are for usability/counselor/ISO 25010 evaluation and must **not** be assumed sufficient to train a statistically reliable 7-class Random Forest classifier (~8–9 records per class is insufficient for stable multiclass generalization).
- **Honesty & Fallback Rule:** If a valid labeled training dataset is not yet available in Phase 4, explicitly document the blocker and retain clearly labeled prototype behavior rather than fabricating training rows or accuracy metrics.

### 10.3 Training, Preprocessing & Leakage Prevention
Implemented in `backend/app/ml/preprocessing.py` and `backend/app/ml/train.py` using official `scikit-learn` utilities (`Pipeline`, `ColumnTransformer`, `SimpleImputer`, `StratifiedGroupKFold` / `StratifiedKFold`, `RandomizedSearchCV` / `GridSearchCV`, `CalibratedClassifierCV`, `joblib`):
1. Validate feature schema names, types, and bounds before training or inference.
2. Fit all imputers and preprocessors strictly inside training folds (never across the full dataset prior to splitting).
3. Group splits by `student_id` via `StratifiedGroupKFold` whenever multiple historical attempts exist per student, ensuring zero cross-split student leakage.
4. Inspect 7-class distribution prior to tuning; evaluate `class_weight="balanced"` or fold-internal resampling **only** when empirically justified via cross-validation—never blindly oversample prior to splitting.
5. Persist the fitted pipeline (`backend/ml_artifacts/random_forest.joblib`) together with versioned provenance metadata (`backend/ml_artifacts/model_metadata.json`).

### 10.4 Model Evaluation & Calibration Protocol
Before promoting any model artifact, `backend/app/ml/evaluate.py` must compute and document:
- Dataset profile: total rows, per-strand class counts across all 7 strands, label provenance, missingness rates, and sample-size limitations.
- Classification metrics: **Overall Accuracy**, **Per-Class Precision**, **Per-Class Recall**, **Per-Class F1-score**, **Macro F1-score**, **7×7 Confusion Matrix**, and **Top-3 Accuracy**.
- Probability calibration: Brier score / reliability curve inspection and (when sample size supports it) `CalibratedClassifierCV` (`sigmoid` vs. `isotonic`) documented in `backend/app/ml/calibration.py`.

### 10.5 Prediction, Top-3 Ranking & Responsible Probability Interpretation
1. `predict_proba(X)` returns aligned model scores across all 7 canonical strands.
2. `Recommendation Ranking Service` sorts all 7 strands descending (with deterministic tie-breaking) and flags Ranks `#1`, `#2`, and `#3` as the **Top 3 Recommended Strands**.
3. The UI presents Rank, Strand Name, Model-Estimated Output Score, Contributing Features, and Human-Readable Explanations.
4. **Mandatory Labeling Rule:** Always label outputs as *Model-Estimated Class Alignment Score* (or *Model-Estimated Class Probability* when calibrated). Never state that a `0.90` (`90%`) model score means a student has a "90% chance of succeeding academically" in that strand.

---

## 11. SHAP Explainable AI Integration (`shap.TreeExplainer`)

Explainability in production is powered exclusively by the Python **`shap`** library using **`shap.TreeExplainer`** (`backend/app/ml/explain.py`).

### 11.1 Multiclass SHAP Handling
Because StrandPath XAI predicts **7 classes**, `explain.py` must explicitly verify and adapt to the installed `shap` version's multiclass output conventions:
- **Modern `shap` (`≥ 0.45`):** `explainer.shap_values(X)` returns a 3D `numpy.ndarray` of shape `(n_samples, n_features, n_classes)`.
- **Legacy `shap`:** returns a `list` of `n_classes` arrays, each of shape `(n_samples, n_features)`.
- Extract the exact 1D vector $\phi_{i, :, c}$ and matching scalar `expected_value[c]` for student $i$ and target class index $c \in \{0..6\}$, verifying class order against `model.classes_` in automated tests.
- *Calibration Note:* If `CalibratedClassifierCV` wraps the `RandomForestClassifier`, extract `TreeExplainer` attributions from the underlying fitted Random Forest estimator(s) (or document the exact aggregation across calibrated folds) and explicitly document the output space (`probability` vs. `raw`) so attribution semantics stay mathematically accurate.

### 11.2 Stable Explanation Response Contract (`ExplanationFactor[]`)

Both Phase 1 (simulated) and Phase 4 (real SHAP) adhere to one stable API response contract so React visualization components remain compatible without redesign:

```json
{
  "student_id": "stu_001",
  "recommendation_id": "rec_2026_001",
  "model_version": "rf-v1.0.0",
  "explanation_source": "shap_tree_explainer",
  "output_space": "probability",
  "strand_code": "STEM",
  "strand_name": "Science, Technology, Engineering, and Mathematics",
  "rank": 1,
  "model_score": 0.84,
  "score_label": "Model-Estimated Alignment Score (Random Forest)",
  "base_value": 0.143,
  "factors": [
    {
      "feature_key": "grade_math",
      "feature_name": "Mathematics Grade",
      "feature_value": "95 / 100",
      "shap_value": 0.184,
      "direction": "positive",
      "importance": 0.184,
      "human_readable_explanation": "A Grade 10 Mathematics score of 95/100 shifted the Random Forest alignment score positively toward STEM relative to the model baseline."
    }
  ]
}
```

- `direction`: `"positive"` ($\phi > \epsilon$), `"negative"` ($\phi < -\epsilon$), or `"negligible"` ($|\phi| \le \epsilon$).
- In **Phase 1**, `explanation_source` MUST be `"simulated_demo_rule"` and clearly labeled *"Simulated feature contribution — actual SHAP analysis is integrated in Phase 4."*

### 11.3 Visualization & Interpretation Safeguards
- Render feature attributions as a **diverging horizontal bar chart** showing positive contributions, negative contributions, raw feature values, contribution magnitudes, and human-readable descriptions.
- **Explicit Guardrails:** SHAP values explain how features move the trained model's output relative to its baseline (`expected_value[c]`). They are **never** reward points, direct intelligence scores, percentages of academic success, or independent proof that the model is accurate or unbiased. Never claim raw SHAP values sum directly to displayed probabilities unless the verified output convention guarantees exact additivity.

---

## 12. Modular Recommendation Engine Architecture

### 12.1 Nine Cohesive Backend Services
1. **Student Feature Preparation Service:** Validates profile completeness and constructs the canonical feature vector (strictly excluding pathway preferences and identifiers).
2. **Academic Profile Processing Service:** Validates 7 read-only subject grades (`0–100`), computes `academic_gwa`, and (if validated) computes `academic_balance_std`.
3. **Aptitude Scoring Service:** Scores submitted aptitude attempts across the 6 canonical domains and persists immutable attempt snapshots.
4. **Career Interest Scoring Service:** Computes normalized `0–100` scores across the 7 canonical domains (and documented subscales) from 5-point Likert attempts.
5. **Physical & Athletic Feature Processing Service:** Validates and normalizes consented physical/athletic indicators and handles availability flags.
6. **Random Forest Prediction Service:** Loads the versioned `random_forest.joblib` pipeline and outputs 7-class model scores.
7. **SHAP Explanation Service:** Executes `shap.TreeExplainer`, extracts class-specific attributions for each ranked strand, and formats `ExplanationFactor[]` with plain-language narratives.
8. **Recommendation Ranking Service:** Ranks all 7 strands, highlights the Top 3, and saves versioned recommendation snapshots in PostgreSQL.
9. **Recommendation Report Service:** Enforces the Counselor Review gate, formats Official Strand Recommendation Reports, dispatches individual or validated bulk notifications, and writes immutable audit logs.

### 12.2 End-to-End Production Workflow
`Student Data` → `Feature Preparation` → `Input Validation` → `Random Forest Prediction` → `Seven-Class Outputs` → `Top Three Ranking` → `SHAP Explanation` → `Human-Readable Explanations` → `Counselor Review` → `Official Report Release`

### 12.3 Phase 1 Demo Scoring vs. Production AI Governance
- Phase 1 retains deterministic weighted alignment demo rules (`frontend/src/utils/recommendations/mockRecommendationEngine.ts`) explicitly badged *"Prototype Recommendation — Demo Logic"* and *"Simulated Explanation."*
- Phase 4 replaces the demo engine with the validated `RandomForestClassifier` + `shap.TreeExplainer` backend pipeline.
- **No Silent Blending:** Never mix or average deterministic demo weights with Random Forest class probabilities. If the Phase 1 weighted formula is preserved for thesis benchmarking, document and run it strictly as a separate **Rule-Based Baseline** for side-by-side comparison.

---

## 13. Psychometric & Assessment Analytics

Psychometric analysis and machine-learning evaluation are **distinct scientific activities** and must be cleanly separated in code, dashboards, and thesis reporting:

| Discipline | Purpose | Approved Procedures & Metrics |
| --- | --- | --- |
| **1. Assessment Scoring** | Quantify an individual student's domain performance | Raw correct counts, percentage domain scores (`0–100%`), normalized Likert scores (`0–100`) |
| **2. Norm-Referenced Interpretation** | Contextualize individual scores against a defined peer group | Mean, Standard Deviation (SD), Percentile Ranks, Z-scores — **only after explicitly defining the reference population** |
| **3. Reliability Analysis (Phase 3)** | Measure internal consistency of assessment instruments | Cronbach's alpha ($\alpha$) per domain / instrument |
| **4. Item Analysis (Phase 3)** | Evaluate quality of individual aptitude questions | Item Difficulty index ($p$), Item Discrimination index ($D$ / point-biserial $r_{pb}$) |
| **5. ML Model Evaluation (Phase 4)** | Evaluate 7-class Random Forest predictive quality | Accuracy, Per-Class Precision/Recall/F1, Macro F1, Top-3 Accuracy, Confusion Matrix, Calibration |

> **Anti-Fabrication Norming Rule:** Never invent national norms or represent Phase 1's fictional demo bell curve as an established population norm. Label simulated Phase 1 pilot distributions explicitly as simulated until live institutional cohorts are collected and defined in Phase 3.

---

## 14. Formal Student Recommendation Lifecycle

Every student recommendation record follows an enforced **6-stage state machine**:

```mermaid
stateDiagram-v2
    [*] --> Profile_Pending
    Profile_Pending --> Assessment_Pending : Official Grades & Profile Complete
    Assessment_Pending --> Assessment_Completed : Both Aptitude & Career Interest Completed
    Assessment_Completed --> Recommendation_Generated : Scoring + RF Prediction + SHAP Generated
    Recommendation_Generated --> Counselor_Review : Counselor Inspects & Records Review
    Counselor_Review --> Report_Released : Counselor Approves & Releases Report
    Report_Released --> Assessment_Completed : Student Retakes Assessment (New Immutable Attempt)
```

### Mandatory Lifecycle Rules
1. **Completeness Gate:** Students missing official grades, required profile fields, Aptitude Assessment, or Career Interest Assessment remain in `Profile Pending` or `Assessment Pending` and cannot generate official recommendations.
2. **Counselor Review Gate:** Official reports cannot transition to `Report Released` without passing `Counselor Review`.
3. **Strict Bulk Report Delivery Exclusions:** Bulk release operations must automatically exclude:
   - Incomplete profiles (`Profile Pending`)
   - Incomplete required assessments (`Assessment Pending`)
   - Missing recommendation results (`Assessment Completed` without inference)
   - Unreviewed recommendations (`Recommendation Generated` not yet approved in `Counselor Review`)
4. **Immutable Retake History:** Retaking either assessment creates a new timestamped attempt row and new versioned recommendation snapshot without overwriting prior attempts, scores, counseling notes, or previously released reports.

---

## 15. Dashboards, Use Cases (`UC-01`–`UC-17`) & Functional Tester Bots

### 15.1 Preserved Portal & Visualization Concepts
- **Student Portal:** 4 KPI cards, Strand Alignment Donut Chart, 6-Domain Aptitude Radar Chart, 7-Domain Career Interest Area Chart, Feature Contribution Diverging Bar Chart, Read-Only Official Academic Record, Editable Profile & Pathway Preferences, Independent Aptitude Assessment, Independent Career Interest Assessment, Assessment History, Notifications Bell & Printable Official Report Modal.
- **Guidance Counselor Portal:** Cohort Dashboard, searchable/filterable Student Directory, Individual Student Profile with Top-3 Strands & Interactive SHAP Panel, Counseling Notes & Follow-Up Status, Individual & Validated Bulk Report Release, Psychometric Analytics, CSV Exports.
- **Master Admin Portal:** User & Demo Account Management, Independent Aptitude & Career Interest Question Bank Management with 100-item CSV/Excel Upload & Validation, 10 Student Tester Bots Control Center, System Activity/Audit Logs, System Settings.

### 15.2 Preserved & Reconciled Use Cases (`UC-01` – `UC-17`)
- **UC-01 — Unified Sign-In & Role-Based Redirection:** Single `/login` form (no role selector) with automatic role routing (`Student`, `Counselor`, `Master Admin`).
- **UC-02 — Authorization Enforcement & Logout:** Frontend guards (Phase 1) paired with server-enforced FastAPI RBAC & ownership checks (Phase 2).
- **UC-03 — View Statistical Student Dashboard:** KPI summary + 4 visual charts accurately badged for Prototype (Phase 1) vs. Random Forest + SHAP (Phase 4).
- **UC-04 — Manage Student Profile, Academic View, Athletic Context & Pathway Preferences:** Read-only official 7-subject grades + GWA; editable contact info, consented athletic indicators, and counselor-reference pathway preferences (excluded from ML inputs).
- **UC-05 — Complete, Save/Resume, Review, Submit & Retake Aptitude Assessment:** Independent 6-domain objective exam with empty-bank safeguard and immutable attempt history.
- **UC-17 — Complete, Save/Resume, Review, Submit & Retake Career Interest Assessment *(Added for Module Independence)*:** Independent 7-domain 5-point Likert assessment with normalized `0–100` scoring and immutable attempt history.
- **UC-06 — Receive, View & Print Official Strand Recommendation Report via Notifications:** Top-bar notification bell opening counselor-approved Official Strand Recommendation Report with Top-3 strands, plain-language SHAP rationale, counselor note, and responsible non-guarantee disclaimer.
- **UC-07 — View Assessment History & Counselor Reviews:** Chronological immutable history of aptitude attempts, interest attempts, recommendation snapshots, and permitted counseling notes.
- **UC-08 — Monitor Counselor Cohort Dashboard & Student Directory:** Cohort KPIs, Strand Distribution Donut, Population Aptitude Radar, and scoped student directory.
- **UC-09 — Inspect Student Profile & Interactive SHAP Explainability Panel:** Synchronized grades, aptitude, interest, athletic context, reference pathways, Top-3 strands, and diverging SHAP contributions across all 7 classes.
- **UC-10 — Record Counseling Notes & Approve Recommendation Review:** Record consultation notes, discussed strands, follow-up status, and complete `Counselor Review`.
- **UC-11 — Release Official Recommendation Reports (Single or Validated Bulk):** Individual release on Student Detail and validated bulk release on Student Assessments / Recommendation Results (excluding incomplete/unreviewed cases).
- **UC-12 — Explore Psychometric Analytics & Export Permitted CSV Reports:** Live descriptive, reliability, and item analytics (Phase 3+) plus permitted CSV exports.
- **UC-13 — Manage System Users & Demo Accounts:** Create, edit, and activate/deactivate accounts across all three roles (blocking self-deactivation).
- **UC-14 — Manage Aptitude & Interest Question Banks + 100-Item CSV/Excel Bulk Upload:** CRUD + formatted template download + preview + duplicate/domain/key validation + Append/Replace modes.
- **UC-15 — Execute 10 Realistic Grade 10 Student Tester Bots (Functional QA Only):** Manage and batch-run 10 fictional Grade 10 test accounts (`bot1.demobot`–`bot10.demobot`, password `bot123`) spanning diverse academic strengths, aptitude/interest profiles, strand patterns, and incomplete states for functional workflow testing only—never used as research respondents, psychometric norms, or ML training data.
- **UC-16 — Audit System Activity Logs & Configure System Settings:** Searchable immutable audit logs across auth, assessments, reviews, releases, and admin actions.

---

## 16. Database Design & Backend Architecture (Phase 2+)

### 16.1 Relational PostgreSQL Schema Overview (Managed via SQLAlchemy + Alembic)

| Table Group | Core Tables | Key Constraints & Design Notes |
| --- | --- | --- |
| **Identity & Access** | `users`, `refresh_tokens`, `audit_logs` | Salted password hashes (`Argon2`/`bcrypt`); `role` enum (`student`, `counselor`, `admin`); `is_active`; immutable audit trail |
| **Student & Academic** | `students`, `counselor_assignments`, `academic_records`, `pathway_preferences`, `physical_athletic_profiles` | `academic_records` strictly read-only to student endpoints; `pathway_preferences` isolated from ML feature views; `counselor_assignments` enforces cohort scoping |
| **Question Banks** | `aptitude_questions`, `interest_questions`, `question_import_batches` | Canonical domain enums; active/archived flags; unique prompt hash / question ID duplicate guard; optional subscale tags on `interest_questions` |
| **Immutable Assessments** | `aptitude_attempts`, `aptitude_responses`, `interest_attempts`, `interest_responses` | Every retake inserts a new timestamped attempt (`status`: `draft`/`submitted`); never overwrites prior attempts; stores computed domain scores |
| **AI Recommendations & XAI** | `recommendations`, `recommendation_strand_scores`, `shap_explanations`, `model_registry` | Links `recommendation_id` to `model_version`, exact attempt IDs, 6-stage `lifecycle_status`, all 7 ranked strand outputs, `base_value`, and structured `ExplanationFactor[]` rows |
| **Counseling & Reports** | `counseling_notes`, `recommendation_reports`, `notifications` | Tracks `reviewed_by_counselor_id`, `reviewed_at`, `released_at`, report snapshot payload, and per-student notification read status |

### 16.2 Layered Backend Design
`FastAPI Endpoint (api/v1/endpoints/)` → `Pydantic Schema Validation (schemas/)` → `RBAC & Ownership Dependency (core/permissions.py)` → `Business Service (services/)` → `Repository (repositories/)` / `ML Module (ml/)` → `PostgreSQL (models/)`.

---

## 17. API & Data Flow Specification

All frontend-to-backend communication routes through `frontend/src/services/api.ts` (Axios) targeting versioned `/api/v1` endpoints.

### 17.1 Documented REST API Endpoint Catalog

| Area | Endpoints (Prefix `/api/v1`) | Access Control |
| --- | --- | --- |
| **1. Authentication** | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` | Public (`login`) / Authenticated |
| **2. Student Profiles** | `GET /students/me`, `PATCH /students/me/profile`, `PUT /students/me/pathways`, `PUT /students/me/athletic-context`, `GET /students`, `GET /students/{student_id}` | Student (own) / Counselor (assigned) / Admin |
| **3. Academic Records** | `GET /students/me/academic-records`, `GET /students/{student_id}/academic-records`, `PUT /admin/students/{student_id}/academic-records` | Read-only for Student & Counselor; Write for Admin/Registrar |
| **4. Aptitude Assessments** | `GET /assessments/aptitude/active`, `POST /assessments/aptitude/attempts`, `PATCH /assessments/aptitude/attempts/{attempt_id}`, `POST /assessments/aptitude/attempts/{attempt_id}/submit`, `GET /assessments/aptitude/history` | Student (own) / Counselor (read assigned) |
| **5. Career Interest Assessments** | `GET /assessments/interest/active`, `POST /assessments/interest/attempts`, `PATCH /assessments/interest/attempts/{attempt_id}`, `POST /assessments/interest/attempts/{attempt_id}/submit`, `GET /assessments/interest/history` | Student (own) / Counselor (read assigned) |
| **6. Question Banks** | `GET/POST/PATCH/DELETE /questions/aptitude`, `POST /questions/aptitude/import` (CSV/Excel validate & commit), `GET /questions/aptitude/template`, `GET/POST/PATCH/DELETE /questions/interest`, `POST /questions/interest/import` | Master Admin only |
| **7. Recommendations** | `POST /recommendations/generate/{student_id}`, `GET /recommendations/me/latest`, `GET /recommendations/students/{student_id}`, `GET /recommendations/cohort` | Student (own) / Counselor (assigned) / Admin |
| **8. SHAP Explanations** | `GET /explanations/{recommendation_id}`, `GET /explanations/{recommendation_id}/strand/{strand_code}` | Student (own) / Counselor (assigned) |
| **9. Counseling Notes** | `GET /counselors/students/{student_id}/notes`, `POST /counselors/students/{student_id}/notes`, `PATCH /counselors/notes/{note_id}`, `POST /counselors/recommendations/{recommendation_id}/approve` | Counselor (assigned); Student reads permitted released notes |
| **10. Reports** | `GET /reports/me/latest`, `POST /reports/{recommendation_id}/release`, `POST /reports/bulk-release` (strictly enforces review gate), `GET /reports/export/csv` | Student (own released) / Counselor (assigned) |
| **11. Notifications** | `GET /notifications/me`, `PATCH /notifications/{notification_id}/read`, `PATCH /notifications/me/read-all` | Authenticated owner only |
| **12. Analytics** | `GET /analytics/cohort/summary`, `GET /analytics/psychometrics` (descriptive, Cronbach's $\alpha$, item $p$ & $r_{pb}$), `GET /analytics/recommendations/distribution` | Counselor / Master Admin |
| **13. Administration** | `GET/POST/PATCH /admin/users`, `POST /admin/tester-bots/run`, `GET /admin/audit-logs`, `GET/PATCH /admin/settings` | Master Admin only |

### 17.2 Strict Frontend Prohibitions
The React frontend must **NEVER**:
1. Directly load `.joblib` model files.
2. Access or store database credentials.
3. Execute production Random Forest inference in JavaScript/TypeScript.
4. Generate production SHAP attributions in the browser.
5. Rely on hidden UI controls or client-side checks to bypass backend authorization.

---

## 18. Security & Data Privacy Requirements

- **Authentication & Password Security:** Argon2id or bcrypt salted password hashing; login rate limiting; short-lived JWT access tokens + HTTP-only secure refresh cookies (or revocable server-side sessions).
- **Server-Enforced RBAC & Row-Level Scoping:** Every FastAPI endpoint enforces role permissions and object ownership (`student_id == current_user.student_id` for students; assigned section/cohort for counselors; explicit admin permissions for Master Admin).
- **Input & File Validation:** Strict Pydantic v2 payload validation, parameterized SQLAlchemy queries, CSV/Excel MIME/size/cell sanitization (including CSV formula-injection escaping on exports).
- **Secrets Management:** All secrets (`DATABASE_URL`, `JWT_SECRET_KEY`, CORS origins) loaded strictly via environment variables (`.env` git-ignored; `.env.example` committed with placeholders only).
- **Audit Logging & Data Minimization:** Immutable server-side logs for auth events, assessment submissions, counselor approvals, report releases, user CRUD, and question-bank imports; exclude personal identifiers from ML feature vectors and model artifacts; apply TLS in transit and encrypted backups in deployment.

---

## 19. Five-Phase Development Roadmap

### Phase 1 — UI/UX Design, Frontend Prototype & Deterministic Demo Logic *(Implemented — Minor Alignment Patch Identified)*
- **Objectives:** Validate end-to-end role-based UX, assessment flows, counselor review/release workflows, and API-compatible frontend contracts using deterministic simulated logic.
- **Functional Scope:** Unified `/login` simulation; Student, Counselor, and Admin portals; read-only official grades; editable profile & pathway preferences; independent Aptitude Assessment and independent Career Interest Assessment; question bank UI + 100-item CSV/Excel upload & validation; 10 functional student tester bots; dashboards, notifications bell, printable report modal, bulk release simulation, deterministic demo recommendations, and simulated `ExplanationFactor[]` diverging bar charts.
- **Technical Requirements:** React 18 + TypeScript + Vite + Tailwind + Joy UI + Recharts + React Router + Axios (`src/services/api.ts`) + Zod; zero TanStack dependencies; explicit prototype/simulated labels everywhere.
- **Expected Deliverables:** Working React frontend prototype (`frontend/`), centralized Axios client, stable TypeScript contracts matching FastAPI schemas, automated Vitest suites.
- **Acceptance Criteria:**
  - All 3 portals build cleanly (`tsc -b && vite build`) with 0 TypeScript/console errors.
  - Unified `/login` routes roles without a manual role selector and blocks unauthorized routes via guards.
  - Aptitude Assessment and Career Interest Assessment operate independently with save/resume, scoring, and immutable history.
  - CSV/Excel question upload validates domains, options, keys, and duplicates with row-level reporting.
  - All 7 canonical strand names (`TVL-ICT`, `Arts and Design`, etc.) and 6 canonical aptitude domain names are consistent across UI and code.
  - Every simulated recommendation and explanation explicitly states it is demo logic (never Random Forest or actual SHAP).
  - All 10 tester bots run end-to-end functional workflows cleanly.
- **Dependencies:** Approved domain framework and revised `processInitial.MD` blueprint.
- **Testing Requirements:** Frontend Vitest unit/workflow tests covering scoring formulas, CSV/Excel parsing & validation, bot engine realism, RBAC route guards, and simulated explanation contract shape.
- **Phase 1 Workspace Alignment Checklist *(To Apply Only After Blueprint Approval)*:**
  1. Standardize strand/domain labels in `frontend/src/data/strands.ts` (`TVL` → `TVL-ICT`, `Arts & Design` → `Arts and Design`, `Numerical/Verbal/Scientific Reasoning`, `Social and Helping`, `Practical and Hands-on`).
  2. Restore/expose the independent Student `CareerInterestAssessmentPage` route in `StudentLayout.tsx` & `AppRouter.tsx` so students can take/resume/retake Career Interest independently of Aptitude.
  3. Add consented Physical & Athletic Context inputs to `StudentProfilePage.tsx` (distinct from Pathway Preferences).
  4. Enforce the `Counselor Review` prerequisite inside bulk report release simulation (excluding unreviewed/incomplete cases).

### Phase 2 — Backend, Database, Authentication & Server-Enforced RBAC
- **Objectives:** Replace simulated auth and `localStorage` persistence with a production FastAPI + PostgreSQL + Docker Compose backend enforcing server-side RBAC.
- **Functional Scope:** All 13 API domains (auth, student profiles, read-only academic records, aptitude & interest persistence, question banks + CSV/Excel import, counseling notes, report release/bulk release, notifications, audit logs, admin CRUD, QA tester-bot runner).
- **Technical Requirements:** FastAPI, Uvicorn, PostgreSQL, SQLAlchemy 2.x, Alembic migrations, Pydantic v2, Argon2/bcrypt hashing, JWT/session security, Docker & Docker Compose, `.env.example`.
- **Expected Deliverables:** Complete `backend/`, `database/`, `docker-compose.yml`, Alembic initial migration, Axios-wired React frontend (local demo store removed), backend test suite.
- **Acceptance Criteria:**
  - `docker compose up` starts `frontend`, `backend`, and `postgres` cleanly with migrations applied.
  - All frontend CRUD and assessment flows persist to PostgreSQL with zero `localStorage` data dependency.
  - Unauthorized or cross-student API requests return HTTP `401`/`403` enforced server-side.
  - Passwords are stored exclusively as salted hashes; secrets live solely in `.env`.
  - Assessment retakes insert new timestamped rows without overwriting history.
  - Bulk report release API rejects/excludes incomplete or unreviewed student cases.
- **Dependencies:** Approved Phase 1 UI/UX & API contracts; database schema sign-off.
- **Testing Requirements:** Pytest API endpoint tests, Pydantic validation tests, RBAC/row-ownership negative security tests, Alembic migration tests, and frontend-to-backend integration tests.

### Phase 3 — Assessment Scoring & Psychometric Analytics Engine
- **Objectives:** Implement authoritative backend assessment scoring, leak-free feature preparation, and statistically sound psychometric analytics.
- **Functional Scope:** Backend Aptitude Scoring Service, Career Interest Scoring Service (including any documented subscales), Academic Processing Service (GWA vs. dispersion), Physical/Athletic Feature Service, Feature Preparation Service, and Psychometric Analytics API (Mean, SD, Cronbach's $\alpha$, Item Difficulty $p$, Item Discrimination $r_{pb}$, and Percentile/Z-scores when reference cohort is defined).
- **Technical Requirements:** Pure Python / `numpy` / `pandas` statistical services in `backend/app/services/`; strict separation between psychometric validation and ML evaluation.
- **Expected Deliverables:** Validated scoring services, `feature_schema.py`, live Psychometric Analytics dashboard wired to PostgreSQL, documented instrument validity & limitations report.
- **Acceptance Criteria:**
  - Unit tests verify exact aptitude percentage scoring, Likert `0–100` normalization, GWA, and zero pathway-preference leakage in the assembled feature vector.
  - Psychometric endpoints compute exact Mean, SD, Cronbach's $\alpha$, $p$, and $r_{pb}$ on verified datasets without fabricating national norms.
  - Academic achievement (GWA) and academic balance ($\sigma$) are persisted and reported as distinct variables.
- **Dependencies:** Phase 2 PostgreSQL persistence; approved 100-item aptitude blueprint and career interest item-to-domain/subscale mapping.
- **Testing Requirements:** Statistical verification tests against reference calculations, edge-case scoring tests (partial/empty banks, single-item variance), and feature-schema anti-leakage tests.

### Phase 4 — Random Forest Model & SHAP Explainability Integration
- **Objectives:** Train, validate, calibrate, and deploy the production `RandomForestClassifier` and `shap.TreeExplainer` recommendation engine.
- **Functional Scope:** Training-data validation, leak-free preprocessing, `StratifiedGroupKFold` CV, hyperparameter tuning, calibration evaluation, 7-class inference, Top-3 ranking, multiclass `TreeExplainer` attribution, plain-language explanation templates, and full React integration replacing Phase 1 demo logic.
- **Technical Requirements:** `scikit-learn` (`RandomForestClassifier`), `shap` (`TreeExplainer`), `pandas`, `numpy`, `joblib` inside `backend/app/ml/`; versioned artifacts in `backend/ml_artifacts/`.
- **Expected Deliverables:** Reproducible ML training/evaluation scripts, `random_forest.joblib`, `model_metadata.json`, ML evaluation & limitations report, live FastAPI prediction/explanation endpoints, updated React UI displaying real SHAP `ExplanationFactor[]`.
- **Acceptance Criteria:**
  - Official `sklearn.ensemble.RandomForestClassifier` and `shap.TreeExplainer` used exclusively (zero scratch algorithms).
  - Automated tests prove zero train/test student leakage and zero pathway-preference leakage.
  - Evaluation report documents dataset size, 7-class counts, Accuracy, Per-Class Precision/Recall/F1, Macro F1, Top-3 Accuracy, Confusion Matrix, and calibration metrics (zero fabricated numbers).
  - Automated SHAP tests verify multiclass array shapes, `expected_value`, class alignment, and deterministic `ExplanationFactor[]` serialization across all 7 classes.
  - UI accurately labels scores as model-estimated alignment (never "chance of academic success").
  - *Fallback Gate:* If approved labeled training data is unavailable, Phase 4 documents the blocker and preserves clearly labeled prototype mode without fabricating metrics.
- **Dependencies:** Phase 3 validated feature schema; **approved, validly labeled training dataset** (distinct from 10 tester bots and 60 research evaluation respondents).
- **Testing Requirements:** ML schema consistency tests, missing-value & fold-imputation tests, model loading tests, 7-class probability/ranking tests, multiclass SHAP shape & class-mapping tests, and end-to-end API inference tests.

### Phase 5 — System Integration, Validation, ISO/IEC 25010:2023 Evaluation & Deployment
- **Objectives:** Verify full end-to-end system quality, security, counselor/student usability, and production readiness.
- **Functional Scope:** End-to-end integration QA, security/RBAC hardening, performance/load verification, RGC counselor validation sessions, Grade 10 student usability study (60 evaluation respondents distinct from ML training records), **ISO/IEC 25010:2023** evaluation, production deployment, backup procedures, and maintenance documentation.
- **Technical Requirements:** Production Docker Compose with TLS reverse proxy, automated PostgreSQL backup schedule, observability/audit log retention, deployment runbook.
- **Expected Deliverables:** Complete test verification report, RBAC security audit, Counselor Validation & Student Usability report, ISO/IEC 25010:2023 Software Quality Evaluation report, Production Deployment & Maintenance Manual.
- **Acceptance Criteria:**
  - All frontend, backend, ML, SHAP, RBAC, and end-to-end integration test suites pass.
  - Full lifecycle flow (`Profile Pending` → `Assessment Completed` → `Recommendation Generated` → `Counselor Review` → `Report Released`) verified end-to-end.
  - Usability/counselor evaluation results are reported separately from ML classification metrics.
  - ISO/IEC 25010:2023 quality characteristics evaluated and documented.
  - Production environment deployed securely with TLS, secrets isolation, and verified backup/restore drill.
- **Dependencies:** Phases 1–4 completed and accepted.
- **Testing Requirements:** Full cross-layer integration suite, penetration/RBAC audit, load/concurrency testing, explainability consistency checks, and UAT sign-off with counselors.

---

## 20. Layered Testing & Verification Requirements

| Layer | Framework / Tools | Mandatory Verification Scope |
| --- | --- | --- |
| **Frontend Tests** | Vitest + React Testing Library | Unified login & role-based navigation; `ProtectedRoute`/`RoleRoute` enforcement; Aptitude & Career Interest assessment flows; Zod form validation; Top-3 recommendation display; diverging SHAP visualization; report print & notification workflows |
| **Backend Tests** | Pytest + FastAPI `TestClient` | All `/api/v1` endpoints; Pydantic request validation; Argon2/bcrypt auth & token refresh; server-enforced RBAC & row-level ownership (`401`/`403`); PostgreSQL CRUD & immutable attempt history; assessment scoring; recommendation services; counselor report-release & bulk-exclusion permissions |
| **Machine-Learning Tests** | Pytest (`backend/app/tests/test_ml_*.py`) | `feature_schema.py` consistency between training and inference; missing-value fold-scoped handling; zero pathway/student leakage; `joblib` model loading; 7-class `predict_proba` output validity; deterministic Top-3 ranking; multiclass `shap.TreeExplainer` tensor shapes, `expected_value`, and class-specific factor accuracy |
| **Integration Tests** | Pytest + Docker Compose / E2E | Complete student-to-counselor flow: Admin uploads 100-item bank → Student completes Aptitude + Career Interest → Backend scores & runs RF + SHAP → Counselor inspects SHAP & records approval → Report released (single & bulk) → Student receives notification & views formatted report |

> **Scientific Integrity Testing Rule:** Never use fabricated model evaluation metrics, and never treat the 10 functional QA tester bots as statistical validation or ML accuracy benchmarks.

---

## 21. Unresolved Decisions Requiring Researcher, Adviser, Counselor, or Institutional Approval

The following decisions are intentionally left open for formal approval before executing Phases 2–4 (no assumptions have been fabricated):

1. **Approved ML Training Dataset & Label Provenance (Phase 4 Blocker):** What institutional or multi-school dataset (with RGC-validated labels rather than raw enrolled strands) will train the 7-class `RandomForestClassifier`, and what minimum sample count per class (especially `Arts and Design` and `Sports`) is approved?
2. **Official 100-Item Aptitude Blueprint Distribution:** What exact domain item counts across the 6 canonical aptitude domains will subject-matter experts approve for the 100-item exam?
3. **Career Interest Instrument & Subscale Item Mapping:** How many validated 5-point Likert statements per domain will be deployed, and which exact items (if any) will define the optional subscales (*Teamwork and Coaching*, *Practical and Kinesthetic Activities*, *Creative Craft*, *Communication and Storytelling*)?
4. **Physical & Athletic Indicators Standard:** Which exact consented questionnaire items and/or official PE indicators will populate the Physical and Athletic feature set for the `Sports` strand?
5. **Inclusion of Academic Balance (`academic_balance_std`):** Will `academic_balance_std` be retained as a model feature after Phase 4 ablation testing, or excluded to avoid confounding low-variance low-achieving profiles?
6. **Psychometric Reference Population:** What exact cohort boundary (single school vs. division-wide Grade 10 population) defines valid percentile/Z-score norms in Phase 3?
7. **Probability Calibration Method & Counselor Sign-Off Policy:** Will `CalibratedClassifierCV` (`sigmoid` vs. `isotonic`) be enabled based on final dataset size, and will institutional policy mandate written counseling notes before every report approval?
8. **Production Assessment Retake Policy:** How many retakes per school year are permitted in production, and do retakes require counselor unlock approval?
9. **Data Privacy, Minor Consent & Retention Schedule:** What parental consent workflow, anonymization standard, and retention period govern Grade 10 minor records under institutional policy and the Data Privacy Act?
