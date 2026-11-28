# 🎓 StudyHub: Full-Stack Educational Platform for B.Tech CSE & CSE (AI & ML)

[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)
[![Node.js](https://img.shields.io/badge/Node.js-v18%2B%20%7C%20v20%2B-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TailwindCSS-61DAFB.svg)](https://react.dev/)
[![Database](https://img.shields.io/badge/Database-SQLite%20%7C%20PostgreSQL-336791.svg)](https://www.postgresql.org/)

**StudyHub** is a production-ready academic study material and examination repository built specifically for B.Tech Computer Science Engineering (Core) and CSE (Artificial Intelligence & Machine Learning) students.

The platform provides friction-free access to lecture notes, practical files, assignment guidelines, and university previous year question papers (PYQs), alongside a completely isolated Administrative Console for curriculum, document, and feedback management.

---

## 🎨 Design & Branding System

StudyHub follows a minimalist, distraction-free educational visual hierarchy:

| Element | Color Name | Hex Code | Purpose |
| :--- | :--- | :--- | :--- |
| **Background** | Alabaster | `#F8F9F7` | Primary canvas, readable and eye-friendly |
| **Surface / Cards** | Pale Sage Tint | `#EBF0EC` | Component containers, table headers, drawers |
| **Primary Text** | Deep Forest Ink | `#1C2621` | High contrast, accessible typography |
| **Primary Accent** | Muted Sage Green | `#4A7C59` | Navigation pills, buttons, verified badges |
| **Highlight Accent** | Terracotta Coral | `#D96B52` | PYQ highlights, download alerts, important tags |

---

## ⚡ Technology Stack & Architecture Rationale

- **Frontend (`frontend/`):** React 18 with Vite and Tailwind CSS.
  - *Why:* Zero hydration mismatch errors, sub-second hot reload, modular responsive layout, accessible UI primitives, and native tab management.
- **Backend API (`backend/`):** Node.js with Express 5.
  - *Why:* Robust REST endpoints, non-blocking asynchronous I/O, security headers with Helmet, and rate limiting with `express-rate-limit`.
- **Database Engine (`database/`):** Dual-mode support for SQLite and PostgreSQL.
  - *Why:* SQLite provides zero-dependency instant startup for local development and review, while full PostgreSQL schema and migrations guarantee enterprise scale.
- **Separate Admin Dashboard (`admin/`):** Completely independent React application with its own routes, build bundle, and isolated authentication.
  - *Why:* Ordinary students never download or see administrative code bundles.
- **Document Storage (`storage/`):** Modular storage service with Multer validation for PDF uploads, unique filename hashing, and stream-based downloads.
- **Google Sheets API Integration:** Dual-mode integration supporting Google Cloud Service Account (Google Sheets API v4) and Google Apps Script Webhooks with database preservation.
- **Analytics & Usage Tracking:** Anonymized one-way SHA-256 IP hashing for privacy-respecting metrics and Recharts visualizations.

---

## 📁 Project Directory Structure

```text
studyhub/
├── backend/                  # Express REST API Server
│   ├── scripts/              # Database seed & admin creation utilities
│   │   ├── seed.js           # Seeds subjects, test students, and notes
│   │   └── create-admin.js   # CLI utility to create custom admin accounts
│   ├── src/
│   │   ├── config/           # Database & environment configurations
│   │   ├── controllers/      # Auth, Resource, Feedback, and Admin controllers
│   │   ├── middleware/       # Auth JWT verification, validation, upload, tracking
│   │   ├── routes/           # REST endpoint definitions
│   │   ├── services/         # Google Sheets & file storage services
│   │   └── server.js         # Express app initialization
│   └── package.json
│
├── frontend/                 # Student Academic Portal (Port 3000)
│   ├── src/
│   │   ├── components/       # Navbar, Footer, AuthModal, PdfViewerModal
│   │   ├── context/          # Student authentication context
│   │   ├── pages/            # Home, Resources, PYQs, Feedback, About Us
│   │   ├── services/         # Frontend API fetch client
│   │   ├── App.jsx           # Tab & URL parameter router
│   │   └── main.jsx
│   ├── tailwind.config.js    # Exact color palette definition
│   └── package.json
│
├── admin/                    # Dedicated Admin Dashboard (Port 3001)
│   ├── src/
│   │   ├── components/       # AdminSidebar, AdminHeader
│   │   ├── context/          # Admin authentication context
│   │   ├── pages/            # Overview, Students, Resources, Subjects, Feedback, Analytics
│   │   ├── services/         # Admin API client
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── database/                 # Database Schemas & Migrations
│   ├── schema/
│   │   ├── schema.sql        # PostgreSQL / Supabase Schema
│   │   └── sqlite_schema.sql # SQLite Schema
│   └── migrations/
│       └── 001_initial_schema.sql
│
├── storage/                  # Document Storage & SQLite DB
│   └── uploads/
│       └── pdfs/             # Stored PDF documents
│
├── docs/                     # Guides & Technical Documentation
│   ├── admin-upload-guide.md # Document upload & curriculum maintenance guide
│   └── deployment-guide.md   # Local setup, cloud hosting & production guide
│
├── scripts/
│   └── start-all.js          # Concurrently launches backend, frontend, and admin
├── .env.example              # Sample environment template
└── package.json              # Workspace root scripts
```

---

## 🚀 Quickstart Guide

### 1. Initialize and Seed
```bash
cd studyhub
npm run seed
```

### 2. Start All Services Concurrently
```bash
npm run dev
```

The terminal will launch all three services:
- **Backend API:** `http://localhost:5000`
- **Student Portal:** `http://localhost:3000`
- **Admin Dashboard:** `http://localhost:3001`

---

## 🔑 Default Credentials

### Administrator Account
- **Portal URL:** `http://localhost:3001`
- **Username:** `admin`
- **Password:** `AdminPassword123`

### Demo Student Accounts
- **Portal URL:** `http://localhost:3000`
- **Student 1 (CSE Core):** User ID `rahul_cse` / Password `Student123`
- **Student 2 (AI & ML):** User ID `ananya_aiml` / Password `Student123`

---

## 🛡️ Security Architecture

1. **Password Protection:** All passwords are salted and hashed using `bcrypt` (10 rounds). Plaintext passwords are never stored or displayed.
2. **Role Separation:** Admin tokens are signed with `JWT_ADMIN_SECRET` while student tokens use `JWT_STUDENT_SECRET`. Students cannot use student tokens to access `/api/admin/*`.
3. **Protected Downloads:** The `/api/resources/:id/download` route enforces `verifyStudentToken`. Guest visitors can preview resources, but must authenticate to download files.
4. **Google Sheets Security:** Google API keys and Service Account private keys are strictly kept on the server side in `.env`.
5. **Rate Limiting:** Global rate limiting (300 requests/15m) and authentication rate limiting (20 requests/15m) mitigate brute-force and DDoS attacks.
