-- ==============================================================================
-- STUDYHUB DATABASE SCHEMA (PostgreSQL / Supabase compatible)
-- Educational Platform for B.Tech CSE Core and CSE AI & ML
-- ==============================================================================

-- Enable UUID extension if supported
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ACADEMIC YEARS
CREATE TABLE IF NOT EXISTS academic_years (
    id SERIAL PRIMARY KEY,
    year_number INT NOT NULL UNIQUE CHECK (year_number BETWEEN 1 AND 4),
    title VARCHAR(50) NOT NULL,
    semesters VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. SUBJECTS TABLE
CREATE TABLE IF NOT EXISTS subjects (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(50) NOT NULL,
    year INT NOT NULL CHECK (year BETWEEN 1 AND 4),
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    department VARCHAR(50) NOT NULL CHECK (department IN ('both', 'cse', 'aiml')),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subjects_year_sem ON subjects(year, semester);
CREATE INDEX IF NOT EXISTS idx_subjects_dept ON subjects(department);

-- 3. STUDENTS TABLE (Registration & Authentication)
CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    registration_number VARCHAR(50) UNIQUE NOT NULL,
    user_id VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    department VARCHAR(50) DEFAULT 'both' CHECK (department IN ('both', 'cse', 'aiml')),
    year INT DEFAULT 1 CHECK (year BETWEEN 1 AND 4),
    security_question VARCHAR(255),
    security_answer_hash VARCHAR(255),
    account_status VARCHAR(20) DEFAULT 'active' CHECK (account_status IN ('active', 'inactive', 'suspended')),
    login_count INT DEFAULT 0,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_students_user_id ON students(user_id);
CREATE INDEX IF NOT EXISTS idx_students_reg_no ON students(registration_number);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(account_status);

-- 4. ADMINISTRATORS TABLE (Separate Admin Authentication)
CREATE TABLE IF NOT EXISTS administrators (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'moderator')),
    is_active BOOLEAN DEFAULT TRUE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_username ON administrators(username);

-- 5. RESOURCES TABLE (Study Materials & PYQs)
CREATE TABLE IF NOT EXISTS resources (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    subject_id VARCHAR(50) REFERENCES subjects(id) ON DELETE SET NULL,
    subject_name VARCHAR(150) NOT NULL,
    subject_code VARCHAR(50) NOT NULL,
    year INT NOT NULL CHECK (year BETWEEN 1 AND 4),
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    department VARCHAR(50) NOT NULL CHECK (department IN ('both', 'cse', 'aiml')),
    category VARCHAR(50) NOT NULL CHECK (category IN ('notes', 'practical', 'assignment', 'important_questions', 'pyq', 'other')),
    file_path VARCHAR(500) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_size VARCHAR(50) DEFAULT '0 KB',
    file_type VARCHAR(50) DEFAULT 'application/pdf',
    exam_year INT,
    exam_type VARCHAR(50),
    badge VARCHAR(50),
    downloads_count INT DEFAULT 0,
    views_count INT DEFAULT 0,
    is_available BOOLEAN DEFAULT TRUE,
    created_by VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_resources_year_dept ON resources(year, department);
CREATE INDEX IF NOT EXISTS idx_resources_category ON resources(category);
CREATE INDEX IF NOT EXISTS idx_resources_subject ON resources(subject_id);

-- 5B. RESOURCE FILES PERSISTENCE TABLE (Guarantees zero-data-loss for uploaded PDFs across container restarts)
CREATE TABLE IF NOT EXISTS resource_files (
    resource_id VARCHAR(50) PRIMARY KEY REFERENCES resources(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_data BYTEA NOT NULL,
    file_size VARCHAR(50),
    mime_type VARCHAR(100) DEFAULT 'application/pdf',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_resource_files_id ON resource_files(resource_id);

-- 6. FEEDBACK TABLE (User Reviews & Google Sheets Integration)
CREATE TABLE IF NOT EXISTS feedback (
    id VARCHAR(50) PRIMARY KEY,
    student_name VARCHAR(150) NOT NULL,
    registration_number VARCHAR(50),
    email VARCHAR(150),
    category VARCHAR(50) NOT NULL,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    message TEXT NOT NULL,
    synced_to_sheets BOOLEAN DEFAULT FALSE,
    sheets_synced_at TIMESTAMP WITH TIME ZONE,
    sync_error TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_synced ON feedback(synced_to_sheets);

-- 7. USAGE TRACKING & ANALYTICS TABLE (Non-invasive Website Metrics)
CREATE TABLE IF NOT EXISTS website_analytics (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(100),
    user_id VARCHAR(50),
    event_type VARCHAR(50) NOT NULL CHECK (event_type IN ('page_view', 'login', 'resource_view', 'pdf_download', 'search', 'feedback_submit')),
    page_path VARCHAR(255),
    resource_id VARCHAR(50),
    ip_hash VARCHAR(64),
    device_type VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON website_analytics(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON website_analytics(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_resource ON website_analytics(resource_id);

-- 8. DAILY AGGREGATED STATS (For rapid dashboard charts)
CREATE TABLE IF NOT EXISTS daily_stats (
    stat_date DATE PRIMARY KEY,
    unique_visitors INT DEFAULT 0,
    total_logins INT DEFAULT 0,
    total_downloads INT DEFAULT 0,
    total_views INT DEFAULT 0,
    new_registrations INT DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
