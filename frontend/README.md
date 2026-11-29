# StrandPath XAI — Frontend Prototype (Phase 1)

**Thesis Project:** Development of an Explainable AI-Based Aptitude-Interest Profiling and Decision Support System for Senior High School Strand Recommendation Among Grade 10 Students

---

## Overview

This repository contains **Phase 1 (UI/UX Design, Frontend Prototype & Demo Logic)** of the StrandPath XAI decision support web application. It provides working role-based interfaces for **Students**, **Guidance Counselors**, and **Master Administrators**, powered by centralized fictional demo datasets, deterministic rule-based strand recommendation logic, simulated SHAP-style feature contribution charts, and interactive psychometric visualizations.

> **Phase 1 Scope Notice:** Authentication, role-based access control (RBAC), psychometric analytics, strand recommendations, and feature explanations in this phase are **frontend simulations** for UI/UX and workflow validation. Real FastAPI + PostgreSQL APIs, server-enforced RBAC, psychometric norming, Random Forest modeling, and SHAP TreeExplainer computations are intentionally reserved for Phases 2–5.

---

## Tech Stack

- **React 18** + **TypeScript** + **Vite**
- **Tailwind CSS** + **MUI Joy UI** (synchronized light & dark themes)
- **React Router v6** (protected routes & role guards)
- **Axios** (centralized `src/services/api.ts` prepared for Phase 2 FastAPI integration)
- **React Hook Form** + **Zod** (form state & validation)
- **Recharts** (radar, bar, diverging feature contribution, histogram, and pie charts)
- **Lucide React** (icons)
- **Vitest** (unit tests for scoring, recommendations, and analytics)

*(No TanStack Query / React Query is used.)*

---

## Setup & Local Development

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Additional Scripts

```bash
npm run typecheck   # Strict TypeScript check
npm run test        # Run scoring & recommendation engine unit tests
npm run build       # Type-check and build production bundle
npm run preview     # Preview built production bundle locally
```

---

## Phase 1 Demo Login Credentials (Unified Login Page)

All roles sign in through the single `/login` page (quick-fill demo presets are provided in Demo Mode):

| Role | Email | Username | Password | Notes |
| --- | --- | --- | --- | --- |
| **Student (Completed)** | `student@strandpath.demo` | `student.demo` | `student123` | Maya Santos — completed assessments & STEM report |
| **Student (In-Progress)** | `student2@strandpath.demo` | `carlos.reyes` | `student123` | Carlos Reyes — saved aptitude draft to test taking flow |
| **Guidance Counselor** | `counselor@strandpath.demo` | `counselor.demo` | `counselor123` | Dr. Elena Cruz, RGC — student directory, notes, analytics |
| **Master Admin** | `admin@strandpath.demo` | `admin.demo` | `admin123` | Prof. Marco Villanueva — users, question banks, logs |

---

## Architecture & Phase 2–4 Readiness

- `src/services/api.ts`: Centralized Axios instance with auth header interceptor and REST endpoint definitions ready for FastAPI.
- `src/services/demo/`: Storage abstraction layer so React components never depend directly on `localStorage`.
- `src/utils/scoring/`: Isolated aptitude & Likert interest scoring functions.
- `src/utils/recommendations/`: Isolated deterministic prototype engine outputting typed `StudentRecommendationReport` and `ExplanationFactor[]` payloads ready to swap with Phase 4 Random Forest + SHAP API responses.
- `src/utils/analytics/`: Cohort aggregation helpers deriving metrics dynamically from the single centralized dataset.
