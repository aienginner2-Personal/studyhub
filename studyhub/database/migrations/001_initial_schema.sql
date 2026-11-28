-- Initial Schema Migration (Version 001)
-- StudyHub B.Tech Platform
-- Supports PostgreSQL and SQLite syntax standards

CREATE TABLE IF NOT EXISTS academic_years (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year_number INTEGER NOT NULL UNIQUE,
    title TEXT NOT NULL,
    semesters TEXT NOT NULL,
    description TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subjects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    year INTEGER NOT NULL,
    semester INTEGER NOT NULL,
    department TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    registration_number TEXT UNIQUE NOT NULL,
    user_id TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    department TEXT DEFAULT 'both',
    year INTEGER DEFAULT 1,
    security_question TEXT,
    security_answer_hash TEXT,
    account_status TEXT DEFAULT 'active',
    login_count INTEGER DEFAULT 0,
    last_login_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS administrators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'admin',
    is_active INTEGER DEFAULT 1,
    last_login_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS resources (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    subject_id TEXT,
    subject_name TEXT NOT NULL,
    subject_code TEXT NOT NULL,
    year INTEGER NOT NULL,
    semester INTEGER NOT NULL,
    department TEXT NOT NULL,
    category TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size TEXT DEFAULT '0 KB',
    file_type TEXT DEFAULT 'application/pdf',
    exam_year INTEGER,
    exam_type TEXT,
    badge TEXT,
    downloads_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,
    is_available INTEGER DEFAULT 1,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS feedback (
    id TEXT PRIMARY KEY,
    student_name TEXT NOT NULL,
    registration_number TEXT,
    email TEXT,
    category TEXT NOT NULL,
    rating INTEGER NOT NULL,
    message TEXT NOT NULL,
    synced_to_sheets INTEGER DEFAULT 0,
    sheets_synced_at DATETIME,
    sync_error TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS website_analytics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT,
    user_id TEXT,
    event_type TEXT NOT NULL,
    page_path TEXT,
    resource_id TEXT,
    ip_hash TEXT,
    device_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS daily_stats (
    stat_date TEXT PRIMARY KEY,
    unique_visitors INTEGER DEFAULT 0,
    total_logins INTEGER DEFAULT 0,
    total_downloads INTEGER DEFAULT 0,
    total_views INTEGER DEFAULT 0,
    new_registrations INTEGER DEFAULT 0,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
