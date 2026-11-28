# 🚀 StudyHub Deployment & Infrastructure Guide

This guide covers running StudyHub locally, setting up database options, configuring environment variables, connecting cloud file storage, and deploying frontend and backend to production.

---

## 1. Local Development Setup

### Prerequisites
- Node.js v18.0+ or v20.0+ (Tested on Node v20 & v26)
- npm v9.0+

### Clone & Install
```bash
# 1. Enter the studyhub directory
cd studyhub

# 2. Copy the environment configuration template
copy .env.example .env

# 3. Initialize and seed the database with sample data
npm run seed

# 4. Start all three services concurrently (Backend, Student Frontend, Admin Dashboard)
npm run dev
```

### Active Local Ports:
| Service | URL | Description |
| :--- | :--- | :--- |
| **Backend REST API** | `http://localhost:5000` | Express REST API & Health Check |
| **Student Frontend** | `http://localhost:3000` | Public StudyHub Student Portal |
| **Admin Dashboard** | `http://localhost:3001` | Private Admin Management Console |

---

## 2. Database Configuration

StudyHub features a dual-engine database architecture:

### Option A: SQLite (Default Zero-Config Engine)
- **Best for:** Local development, single-server VPS, lightweight deployment.
- **Config in `.env`:**
  ```env
  DB_TYPE=sqlite
  DB_SQLITE_PATH=./storage/studyhub.db
  ```
- **Advantages:** Instant setup, no external server required, stored in `./storage/studyhub.db`.

### Option B: PostgreSQL / Supabase (Production Scalable Engine)
- **Best for:** Enterprise, clustered cloud servers, serverless setups.
- **Config in `.env`:**
  ```env
  DB_TYPE=postgres
  DATABASE_URL=postgresql://postgres:your_password@your-host.supabase.co:5432/postgres
  PG_SSL=true
  ```
- **Migration:**
  Run the PostgreSQL schema located in `database/schema/schema.sql` via psql or Supabase SQL Editor:
  ```bash
  psql -U postgres -d studyhub -f database/schema/schema.sql
  ```

---

## 3. Environment Variables Reference (`.env`)

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Backend API server port |
| `NODE_ENV` | `development` | Environment mode (`development` or `production`) |
| `API_BASE_URL` | `http://localhost:5000` | Public URL of backend API |
| `FRONTEND_URL` | `http://localhost:3000` | CORS origin for student portal |
| `ADMIN_URL` | `http://localhost:3001` | CORS origin for admin portal |
| `JWT_STUDENT_SECRET` | *Random 64-char string* | Secret key for student authentication tokens |
| `JWT_ADMIN_SECRET` | *Random 64-char string* | **Separate** secret key for admin authentication |
| `STORAGE_PROVIDER` | `local` | `local` or `supabase` |
| `LOCAL_STORAGE_DIR` | `./storage/uploads/pdfs` | File directory for uploaded PDFs |
| `MAX_FILE_SIZE_MB` | `50` | Maximum upload size per PDF document |
| `GOOGLE_SHEET_ID` | `""` | Connected Google Sheet ID for feedback sync |
| `GOOGLE_APPS_SCRIPT_URL` | `""` | Google Apps Script Webhook fallback URL |

---

## 4. Production Deployment

### A. Deploying Backend (Render / Railway / DigitalOcean / AWS EC2)
1. Push repository to GitHub or GitLab.
2. In your cloud provider (e.g. Render):
   - **Environment:** Node.js
   - **Build Command:** `cd backend && npm install`
   - **Start Command:** `cd backend && npm start`
   - **Environment Variables:** Set all variables from `.env`.
   - **Persistent Disk:** If using `local` storage and `sqlite`, attach a persistent disk to `./storage` so files and database persist across restarts.

### B. Deploying Student Frontend (Vercel / Netlify / Cloudflare Pages)
1. In Vercel / Netlify:
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Configure environment variable:
   ```env
   VITE_API_BASE_URL=https://your-api-domain.com/api
   ```

### C. Deploying Admin Dashboard (Vercel / Netlify on Separate Subdomain)
1. Deploy as a separate project pointing to `admin/`:
   - **Root Directory:** `admin`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Map your custom admin domain, e.g., `admin.studyhub.edu`.
3. Configure backend `.env`:
   ```env
   ADMIN_URL=https://admin.studyhub.edu
   ```

---

## 5. Security Checklist Before Going Live

1. **Rotate JWT Secrets:** Replace default JWT secrets with secure 64-byte random strings (`openssl rand -hex 32`).
2. **Enforce HTTPS:** Ensure all requests to frontend, admin, and backend are served over TLS/SSL.
3. **Change Default Admin Password:** Run `npm run create-admin` with a strong password.
4. **Configure CORS:** Limit `FRONTEND_URL` and `ADMIN_URL` strictly to your production domains.
5. **Rate Limiting:** Enabled by default (300 requests/15m globally, 20 requests/15m for login/register).
