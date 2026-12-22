-- ==============================================================================
-- STUDYHUB SQLITE SCHEMA (Zero-configuration local database)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS academic_years (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    year_number INTEGER NOT NULL UNIQUE CHECK (year_number BETWEEN 1 AND 4),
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
    year INTEGER NOT NULL CHECK (year BETWEEN 1 AND 4),
    semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
    department TEXT NOT NULL CHECK (department IN ('both', 'cse', 'aiml')),
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subjects_year_sem ON subjects(year, semester);
CREATE INDEX IF NOT EXISTS idx_subjects_dept ON subjects(department);

CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    registration_number TEXT UNIQUE NOT NULL,
    user_id TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    department TEXT DEFAULT 'both' CHECK (department IN ('both', 'cse', 'aiml')),
    year INTEGER DEFAULT 1 CHECK (year BETWEEN 1 AND 4),
    security_question TEXT,
    security_answer_hash TEXT,
    account_status TEXT DEFAULT 'active' CHECK (account_status IN ('active', 'inactive', 'suspended')),
    login_count INTEGER DEFAULT 0,
    last_login_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_students_user_id ON students(user_id);
CREATE INDEX IF NOT EXISTS idx_students_reg_no ON students(registration_number);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(account_status);

CREATE TABLE IF NOT EXISTS administrators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'moderator')),
    is_active INTEGER DEFAULT 1,
    last_login_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_username ON administrators(username);

CREATE TABLE IF NOT EXISTS resources (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    subject_id TEXT REFERENCES subjects(id) ON DELETE SET NULL,
    subject_name TEXT NOT NULL,
    subject_code TEXT NOT NULL,
    year INTEGER NOT NULL CHECK (year BETWEEN 1 AND 4),
    semester INTEGER NOT NULL CHECK (semester BETWEEN 1 AND 8),
    department TEXT NOT NULL CHECK (department IN ('both', 'cse', 'aiml')),
    category TEXT NOT NULL CHECK (category IN ('notes', 'practical', 'assignment', 'important_questions', 'pyq', 'other')),
    file_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size TEXT DEFAULT '0 KB',
    file_type TEXT DEFAULT 'application/pdf',
    exam_year INTEGER,
    exam_type TEXT,
    unit_number INTEGER CHECK (unit_number BETWEEN 1 AND 5),
    badge TEXT,
    downloads_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,
    is_available INTEGER DEFAULT 1,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_resources_year_dept ON resources(year, department);
CREATE INDEX IF NOT EXISTS idx_resources_category ON resources(category);
CREATE INDEX IF NOT EXISTS idx_resources_subject ON resources(subject_id);

-- 5B. RESOURCE FILES PERSISTENCE TABLE (Guarantees zero-data-loss for uploaded PDFs across container restarts)
CREATE TABLE IF NOT EXISTS resource_files (
    resource_id TEXT PRIMARY KEY REFERENCES resources(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_data BLOB NOT NULL,
    file_size TEXT,
    mime_type TEXT DEFAULT 'application/pdf',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_resource_files_id ON resource_files(resource_id);

CREATE TABLE IF NOT EXISTS feedback (
    id TEXT PRIMARY KEY,
    student_name TEXT NOT NULL,
    registration_number TEXT,
    email TEXT,
    category TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    message TEXT NOT NULL,
    synced_to_sheets INTEGER DEFAULT 0,
    sheets_synced_at DATETIME,
    sync_error TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_synced ON feedback(synced_to_sheets);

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

CREATE INDEX IF NOT EXISTS idx_analytics_event_type ON website_analytics(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON website_analytics(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_resource ON website_analytics(resource_id);

CREATE TABLE IF NOT EXISTS daily_stats (
    stat_date TEXT PRIMARY KEY,
    unique_visitors INTEGER DEFAULT 0,
    total_logins INTEGER DEFAULT 0,
    total_downloads INTEGER DEFAULT 0,
    total_views INTEGER DEFAULT 0,
    new_registrations INTEGER DEFAULT 0,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_study_stats (
    student_id INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
    total_study_seconds INTEGER DEFAULT 0,
    today_study_seconds INTEGER DEFAULT 0,
    daily_goal_minutes INTEGER DEFAULT 30,
    points INTEGER DEFAULT 0,
    current_streak INTEGER DEFAULT 0,
    last_study_date TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_resource_activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    last_action TEXT NOT NULL CHECK (last_action IN ('preview', 'download')),
    preview_count INTEGER DEFAULT 0,
    download_count INTEGER DEFAULT 0,
    points_awarded INTEGER DEFAULT 0,
    first_accessed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_accessed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_student_activity_student ON student_resource_activity(student_id, last_accessed_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_activity_resource ON student_resource_activity(resource_id);

CREATE TABLE IF NOT EXISTS resource_summaries (
    resource_id TEXT PRIMARY KEY REFERENCES resources(id) ON DELETE CASCADE,
    title TEXT,
    tldr TEXT,
    summary_json TEXT NOT NULL,
    model_used TEXT,
    language TEXT DEFAULT 'en',
    generated_by_user_id TEXT,
    read_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_summary_reads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    points_awarded INTEGER DEFAULT 5,
    read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(student_id, resource_id)
);

CREATE INDEX IF NOT EXISTS idx_student_summary_reads_student ON student_summary_reads(student_id);

CREATE TABLE IF NOT EXISTS resource_quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    resource_id TEXT UNIQUE NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    subject_id TEXT,
    subject_name TEXT,
    subject_code TEXT,
    unit_number INTEGER CHECK (unit_number BETWEEN 1 AND 5),
    questions_json TEXT NOT NULL,
    question_count INTEGER DEFAULT 10,
    model_used TEXT,
    is_published INTEGER DEFAULT 1,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_resource_quizzes_resource ON resource_quizzes(resource_id);
CREATE INDEX IF NOT EXISTS idx_resource_quizzes_published ON resource_quizzes(is_published);

CREATE TABLE IF NOT EXISTS student_quiz_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    quiz_id INTEGER NOT NULL REFERENCES resource_quizzes(id) ON DELETE CASCADE,
    resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    subject_code TEXT,
    subject_name TEXT,
    unit_number INTEGER,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    accuracy_percent INTEGER NOT NULL,
    answers_json TEXT,
    points_awarded INTEGER DEFAULT 0,
    completed_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student ON student_quiz_attempts(student_id, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_quiz ON student_quiz_attempts(quiz_id);

CREATE TABLE IF NOT EXISTS student_custom_quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    resource_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    difficulty TEXT DEFAULT 'Mixed',
    questions_json TEXT NOT NULL,
    question_count INTEGER DEFAULT 10,
    model_used TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_custom_quizzes_student ON student_custom_quizzes(student_id, resource_id);
