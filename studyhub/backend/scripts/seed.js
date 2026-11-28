const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('../src/config/db');
const environment = require('../src/config/environment');

// Ensure PDF storage directory exists
if (!fs.existsSync(environment.localStorageDir)) {
  fs.mkdirSync(environment.localStorageDir, { recursive: true });
}

// Generate a valid sample PDF file if none exists
const samplePdfPath = path.join(environment.localStorageDir, 'sample-handbook.pdf');
if (!fs.existsSync(samplePdfPath)) {
  // Minimal valid PDF binary buffer
  const samplePdfContent = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000009 00000 n\n0000000052 00000 n\n0000000101 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF\n"
  );
  fs.writeFileSync(samplePdfPath, samplePdfContent);
}

async function seed() {
  console.log('🌱 Starting StudyHub Database Seeding...');
  await db.initDatabase();

  const salt = await bcrypt.genSalt(10);
  const studentPasswordHash = await bcrypt.hash('Student123', salt);
  const studentAnswerHash = await bcrypt.hash('engineering', salt);
  const adminPasswordHash = await bcrypt.hash('PRABHAT2008', salt);

  // 1. Seed Administrator
  await db.run(
    `INSERT OR REPLACE INTO administrators (id, username, email, full_name, password_hash, role, is_active)
     VALUES (1, 'abhisheksharma', 'aiengineer2@gmail.com', 'Abhishek Sharma', ?, 'super_admin', 1)`,
    [adminPasswordHash]
  );

  // 2. Seed Academic Years
  const years = [
    { year: 1, title: '1st Year', semesters: 'Semester 1 & 2', description: 'Foundations of engineering, applied mathematics, computational problem solving, and basic science.' },
    { year: 2, title: '2nd Year', semesters: 'Semester 3 & 4', description: 'Core data structures, algorithms, discrete mathematics, OOP in Java, and Python for AI.' },
    { year: 3, title: '3rd Year', semesters: 'Semester 5 & 6', description: 'Operating systems, computer networks, machine learning fundamentals, and database architectures.' },
    { year: 4, title: '4th Year', semesters: 'Semester 7 & 8', description: 'Advanced electives, deep learning, cloud architectures, computer vision, and capstone projects.' }
  ];

  for (const y of years) {
    await db.run(
      `INSERT OR REPLACE INTO academic_years (id, year_number, title, semesters, description, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [y.year, y.year, y.title, y.semesters, y.description]
    );
  }

  // 3. Seed Subjects (CSE Core & CSE AI & ML)
  const subjects = [
    // 1st Year
    { id: 'MA101', name: 'Engineering Mathematics I', code: 'MA101', year: 1, semester: 1, department: 'both', description: 'Calculus, linear algebra, vector calculus and differential equations.' },
    { id: 'CS101', name: 'Programming for Problem Solving (C)', code: 'CS101', year: 1, semester: 1, department: 'both', description: 'Introduction to algorithmic problem solving, loops, arrays, pointers, and memory allocation in C.' },
    { id: 'EC101', name: 'Digital Logic & Electronics', code: 'EC101', year: 1, semester: 2, department: 'both', description: 'Boolean algebra, logic gates, combinational and sequential circuit design.' },
    
    // 2nd Year
    { id: 'CS301', name: 'Data Structures & Algorithms', code: 'CS301', year: 2, semester: 3, department: 'both', description: 'Linear & non-linear structures, sorting, searching, trees, graphs, and algorithmic complexity.' },
    { id: 'CS302', name: 'Object-Oriented Programming (Java)', code: 'CS302', year: 2, semester: 3, department: 'both', description: 'OOP paradigms, inheritance, interfaces, multi-threading, and Java collections.' },
    { id: 'MA301', name: 'Discrete Mathematics', code: 'MA301', year: 2, semester: 3, department: 'both', description: 'Set theory, propositional logic, graph theory, combinatorics, and proof techniques.' },
    { id: 'AI301', name: 'Python for AI & ML', code: 'AI301', year: 2, semester: 3, department: 'aiml', description: 'Scientific computing with NumPy, Pandas, Matplotlib, and statistical foundations for AI.' },
    { id: 'CS303', name: 'Computer Organization & Architecture', code: 'CS303', year: 2, semester: 3, department: 'cse', description: 'CPU datapath, pipelining, memory hierarchy, cache coherence, and I/O bus systems.' },
    { id: 'CS401', name: 'Operating Systems', code: 'CS401', year: 2, semester: 4, department: 'both', description: 'Process scheduling, deadlocks, virtual memory, paging, and storage management.' },
    { id: 'CS402', name: 'Database Management Systems', code: 'CS402', year: 2, semester: 4, department: 'both', description: 'Relational algebra, SQL, normal forms, transaction ACID properties, and indexing.' },
    { id: 'AI401', name: 'Artificial Intelligence Foundations', code: 'AI401', year: 2, semester: 4, department: 'aiml', description: 'State space search, A*, Minimax, knowledge representation, and probabilistic reasoning.' },
    
    // 3rd Year
    { id: 'CS501', name: 'Design & Analysis of Algorithms', code: 'CS501', year: 3, semester: 5, department: 'both', description: 'Divide and conquer, dynamic programming, greedy methods, NP-completeness.' },
    { id: 'CS502', name: 'Computer Networks', code: 'CS502', year: 3, semester: 5, department: 'both', description: 'OSI & TCP/IP stack, routing protocols, sliding window, TCP congestion control.' },
    { id: 'AI501', name: 'Machine Learning Foundations', code: 'AI501', year: 3, semester: 5, department: 'aiml', description: 'Supervised and unsupervised learning, regression, classification, SVMs, clustering.' },
    { id: 'CS601', name: 'Compiler Design', code: 'CS601', year: 3, semester: 6, department: 'cse', description: 'Lexical analysis, parsers (LL, LR), intermediate representation, and code optimization.' },
    { id: 'AI601', name: 'Deep Learning & Neural Networks', code: 'AI601', year: 3, semester: 6, department: 'aiml', description: 'Backpropagation, CNNs, RNNs, transformers, and deep representation learning.' },

    // 4th Year
    { id: 'CS701', name: 'Cloud Computing & Distributed Systems', code: 'CS701', year: 4, semester: 7, department: 'both', description: 'Virtualization, microservices, consensus algorithms, Paxos, and AWS/GCP paradigms.' },
    { id: 'AI701', name: 'Natural Language Processing', code: 'AI701', year: 4, semester: 7, department: 'aiml', description: 'Tokenization, embeddings, seq2seq, self-attention, and large language models.' }
  ];

  for (const s of subjects) {
    await db.run(
      `INSERT OR REPLACE INTO subjects (id, name, code, year, semester, department, description)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [s.id, s.name, s.code, s.year, s.semester, s.department, s.description]
    );
  }

  // 4. Seed Academic Resources (Notes, Practicals, Assignments, PYQs)
  const sampleResources = [
    {
      id: 'res-dsa-notes',
      title: 'Data Structures & Algorithms - Complete Handwritten Notes',
      description: 'Comprehensive chapter-wise lecture notes covering arrays, linked lists, trees, AVL trees, graph traversals, and dynamic programming.',
      subject_id: 'CS301',
      subject_name: 'Data Structures & Algorithms',
      subject_code: 'CS301',
      year: 2,
      semester: 3,
      department: 'both',
      category: 'notes',
      file_name: 'sample-handbook.pdf',
      file_size: '6.2 MB',
      badge: 'High Yield',
      exam_year: null,
      exam_type: null,
      downloads_count: 142,
      views_count: 380
    },
    {
      id: 'res-dsa-lab',
      title: 'DSA Lab Manual & Solved Code Experiments',
      description: 'Full practical file with problem statements, C/C++ source code implementations, dry-run tables, and viva questions.',
      subject_id: 'CS301',
      subject_name: 'Data Structures & Algorithms',
      subject_code: 'CS301',
      year: 2,
      semester: 3,
      department: 'both',
      category: 'practical',
      file_name: 'sample-handbook.pdf',
      file_size: '4.5 MB',
      badge: 'Lab Manual',
      exam_year: null,
      exam_type: null,
      downloads_count: 98,
      views_count: 210
    },
    {
      id: 'res-dsa-pyq-2024',
      title: 'DSA End-Semester Examination Question Paper 2024',
      description: 'Official university question paper with step-by-step marking scheme and detailed answer keys.',
      subject_id: 'CS301',
      subject_name: 'Data Structures & Algorithms',
      subject_code: 'CS301',
      year: 2,
      semester: 3,
      department: 'both',
      category: 'pyq',
      file_name: 'sample-handbook.pdf',
      file_size: '1.8 MB',
      badge: 'Verified Solved',
      exam_year: 2024,
      exam_type: 'End-Sem',
      downloads_count: 215,
      views_count: 530
    },
    {
      id: 'res-py-aiml-notes',
      title: 'Python for AI/ML Scientific Computing Notes',
      description: 'Detailed modules on vectorized computation in NumPy, broadcasting, multi-indexing in Pandas, and matplotlib charts.',
      subject_id: 'AI301',
      subject_name: 'Python for AI & ML',
      subject_code: 'AI301',
      year: 2,
      semester: 3,
      department: 'aiml',
      category: 'notes',
      file_name: 'sample-handbook.pdf',
      file_size: '5.1 MB',
      badge: 'AIML Special',
      exam_year: null,
      exam_type: null,
      downloads_count: 167,
      views_count: 420
    },
    {
      id: 'res-os-notes',
      title: 'Operating Systems Complete Module Guide',
      description: 'Process states, scheduling algorithms (FCFS, SJF, Round Robin), Semaphore synchronization, Bankers algorithm, and paging.',
      subject_id: 'CS401',
      subject_name: 'Operating Systems',
      subject_code: 'CS401',
      year: 2,
      semester: 4,
      department: 'both',
      category: 'notes',
      file_name: 'sample-handbook.pdf',
      file_size: '7.0 MB',
      badge: 'Exam Favorite',
      exam_year: null,
      exam_type: null,
      downloads_count: 189,
      views_count: 460
    },
    {
      id: 'res-os-pyq-2023',
      title: 'Operating Systems End-Semester Exam Paper 2023',
      description: 'University end-semester question paper with numerical problems on page replacement and disk scheduling algorithms.',
      subject_id: 'CS401',
      subject_name: 'Operating Systems',
      subject_code: 'CS401',
      year: 2,
      semester: 4,
      department: 'both',
      category: 'pyq',
      file_name: 'sample-handbook.pdf',
      file_size: '2.1 MB',
      badge: 'Mid-Sem & End-Sem',
      exam_year: 2023,
      exam_type: 'End-Sem',
      downloads_count: 130,
      views_count: 310
    },
    {
      id: 'res-dbms-imp',
      title: 'DBMS Top 50 University Exam Questions & Answers',
      description: 'Curated high-frequency question bank covering B+ Trees, 3NF vs BCNF decompositions, serializability, and SQL queries.',
      subject_id: 'CS402',
      subject_name: 'Database Management Systems',
      subject_code: 'CS402',
      year: 2,
      semester: 4,
      department: 'both',
      category: 'important_questions',
      file_name: 'sample-handbook.pdf',
      file_size: '3.2 MB',
      badge: 'Important',
      exam_year: null,
      exam_type: null,
      downloads_count: 245,
      views_count: 590
    },
    {
      id: 'res-ml-notes',
      title: 'Machine Learning Mathematical Foundations & Algorithms',
      description: 'Loss formulation for Linear/Logistic Regression, maximum margin derivation in SVMs, Decision Trees, and K-Means.',
      subject_id: 'AI501',
      subject_name: 'Machine Learning Foundations',
      subject_code: 'AI501',
      year: 3,
      semester: 5,
      department: 'aiml',
      category: 'notes',
      file_name: 'sample-handbook.pdf',
      file_size: '8.4 MB',
      badge: 'High Yield',
      exam_year: null,
      exam_type: null,
      downloads_count: 310,
      views_count: 720
    },
    {
      id: 'res-cn-pyq-2024',
      title: 'Computer Networks Mid-Semester Paper 2024',
      description: 'Official Mid-Semester paper with subnetting calculations, Dijkstra link-state queries, and socket programming questions.',
      subject_id: 'CS502',
      subject_name: 'Computer Networks',
      subject_code: 'CS502',
      year: 3,
      semester: 5,
      department: 'both',
      category: 'pyq',
      file_name: 'sample-handbook.pdf',
      file_size: '1.9 MB',
      badge: 'Mid-Sem',
      exam_year: 2024,
      exam_type: 'Mid-Sem',
      downloads_count: 178,
      views_count: 390
    }
  ];

  for (const r of sampleResources) {
    await db.run(
      `INSERT OR REPLACE INTO resources (
        id, title, description, subject_id, subject_name, subject_code,
        year, semester, department, category, file_path, file_name,
        file_size, file_type, exam_year, exam_type, badge, downloads_count,
        views_count, is_available, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'application/pdf', ?, ?, ?, ?, ?, 1, 'admin')`,
      [
        r.id, r.title, r.description, r.subject_id, r.subject_name, r.subject_code,
        r.year, r.semester, r.department, r.category, r.file_name, r.file_name,
        r.file_size, r.exam_year, r.exam_type, r.badge, r.downloads_count, r.views_count
      ]
    );
  }

  // 5. Seed Test Students
  const students = [
    {
      name: 'Rahul Sharma',
      regNo: '220103001',
      userId: 'rahul_cse',
      dept: 'cse',
      year: 2
    },
    {
      name: 'Ananya Verma',
      regNo: '220103042',
      userId: 'ananya_aiml',
      dept: 'aiml',
      year: 2
    },
    {
      name: 'Arjun Singh',
      regNo: '210103019',
      userId: 'arjun_core',
      dept: 'cse',
      year: 3
    }
  ];

  for (const s of students) {
    await db.run(
      `INSERT OR REPLACE INTO students (
        id, full_name, registration_number, user_id, password_hash, 
        department, year, security_question, security_answer_hash, 
        account_status, login_count, last_login_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'What is your primary high school name?', ?, 'active', 5, CURRENT_TIMESTAMP)`,
      [
        students.indexOf(s) + 1,
        s.name,
        s.regNo,
        s.userId,
        studentPasswordHash,
        s.dept,
        s.year,
        studentAnswerHash
      ]
    );
  }

  // 6. Seed Sample Feedback
  const sampleFeedback = [
    {
      id: 'fb-seed-01',
      name: 'Rahul Sharma',
      regNo: '220103001',
      email: 'rahul.sharma@example.edu',
      category: 'Course Content',
      rating: 5,
      message: 'The Data Structures handwritten notes are extremely well structured with dry run tables. Helped me score an A in Mid-Sem!',
      synced: 1
    },
    {
      id: 'fb-seed-02',
      name: 'Ananya Verma',
      regNo: '220103042',
      email: 'ananya.aiml@example.edu',
      category: 'Resource Request',
      rating: 5,
      message: 'Could you please upload the Computer Vision lab files for Semester 7 as well? The portal is phenomenal and super clean.',
      synced: 1
    },
    {
      id: 'fb-seed-03',
      name: 'Vikram Malhotra',
      regNo: '230103012',
      email: 'vikram.m@example.edu',
      category: 'Website UI/UX',
      rating: 5,
      message: 'Love the minimalist Alabaster and Sage Green theme. Clean, distraction-free, and fast on mobile!',
      synced: 0
    }
  ];

  for (const f of sampleFeedback) {
    await db.run(
      `INSERT OR REPLACE INTO feedback (id, student_name, registration_number, email, category, rating, message, synced_to_sheets)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [f.id, f.name, f.regNo, f.email, f.category, f.rating, f.message, f.synced]
    );
  }

  // 7. Seed Daily Stats for Analytics
  const today = new Date();
  for (let i = 14; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const visitors = Math.floor(45 + Math.random() * 35);
    const logins = Math.floor(25 + Math.random() * 20);
    const downloads = Math.floor(35 + Math.random() * 30);
    const views = visitors * 3 + Math.floor(Math.random() * 15);
    const registrations = i % 3 === 0 ? Math.floor(1 + Math.random() * 4) : 0;

    await db.run(
      `INSERT OR REPLACE INTO daily_stats (stat_date, unique_visitors, total_logins, total_downloads, total_views, new_registrations)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [dateStr, visitors, logins, downloads, views, registrations]
    );
  }

  console.log('✅ StudyHub Database successfully seeded with:');
  console.log('   - 1 Super Admin Account (admin / AdminPassword123)');
  console.log('   - 3 Test Students (e.g. rahul_cse / Student123)');
  console.log('   - 4 Academic Years');
  console.log(`   - ${subjects.length} Subjects (CSE Core & CSE AI & ML)`);
  console.log(`   - ${sampleResources.length} Study Materials & PYQs`);
  console.log(`   - Sample feedback and 15 days of analytics`);
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
