# 📘 StudyHub Administrator Guide: Document Upload & Curriculum Management

Welcome to the **StudyHub Administrator Guide**. This guide explains how you can manage educational documents, subjects, curriculum years, PYQs, and Google Sheets synchronization completely through the web dashboard—without needing to edit code.

---

## 🔑 1. How to Create the First Administrator Account

When deploying or running StudyHub for the first time, initialize the database and create the primary Super Administrator account using the built-in CLI utility.

### Command to Seed Initial Admin
Run the following from the root directory:
```bash
npm run seed
```
This automatically sets up:
- **Username:** `admin`
- **Password:** `AdminPassword123`
- **Email:** `admin@studyhub.edu`
- **Role:** `super_admin`

### Creating a Custom Administrator Account
To create a custom administrator or reset an existing admin's password:
```bash
npm run create-admin <username> <password> <email>
```
*Example:*
```bash
npm run create-admin prof_sharma SecurePass2026! sharma@college.edu
```

---

## 🖥️ 2. Accessing the Admin Dashboard

1. Start the admin portal:
   ```bash
   npm run dev:admin
   ```
2. Open your browser and navigate to:
   **`http://localhost:3001`** (or your production admin domain).
3. Enter your administrator username and password.
4. You will be redirected to the **Dashboard Overview**.

---

## 📄 3. Where PDF Documents are Stored

- **Physical Storage Location:**
  All uploaded PDF files are stored safely in:
  ```text
  studyhub/storage/uploads/pdfs/
  ```
- **File Naming & Integrity:**
  When you upload a file through the dashboard, StudyHub generates an unguessable unique timestamp suffix (e.g., `1732812000-dsa-unit1-notes.pdf`) to prevent naming collisions and overwrite hazards.
- **Direct Placement (Bulk Imports):**
  If you have a batch of pre-existing PDFs, you can copy them directly into `studyhub/storage/uploads/pdfs/` and attach them via the dashboard or seed script.

---

## 📤 4. How to Upload Documents Through the Admin Dashboard

You do **not** need to touch source code or edit HTML/JS to add notes!

1. In the Admin Dashboard left sidebar, click **"Resource Management"**.
2. Click the green button **"+ Upload New Document (PDF)"** in the top right corner.
3. Fill in the modal fields:
   - **Document Title:** Enter a descriptive name (e.g., `Data Structures Handwritten Notes (Units 1-5)`).
   - **Description:** Provide brief highlights (e.g., `Includes AVL Trees, Graph BFS/DFS, and dynamic programming`).
   - **Academic Year:** Select `1st Year`, `2nd Year`, `3rd Year`, or `4th Year`.
   - **Semester:** Select `Sem 1` through `Sem 8`.
   - **Branch / Stream:**
     - Select `Both (Common)` if it applies to both CSE Core and AI & ML.
     - Select `CSE Core` if exclusive to Core computing.
     - Select `CSE (AI & ML)` if exclusive to the Artificial Intelligence specialization.
   - **Subject:** Select the subject from the dropdown list (e.g., `[CS301] Data Structures & Algorithms`).
   - **Category:** Choose `Notes (PDF)`, `Practical File (PDF)`, `Assignment`, `Important Questions`, `Previous Year Paper (PYQ)`, or `Other`.
   - **Badge (Optional):** Enter a highlight tag (e.g., `High Yield`, `Lab Manual`, `Formula Sheet`).
   - **Attach PDF Document:** Click "Browse" and choose your `.pdf` file (max 50 MB).
4. Click **"Upload & Publish"**.
5. The document is immediately available to registered students on the public website!

---

## 📚 5. How to Add a New Subject

If your university adds a new course or you want to expand the curriculum:

1. In the Admin Dashboard sidebar, click **"Curriculum & Subjects"**.
2. Click the **"+ Add New Subject"** button.
3. Fill in the details:
   - **Subject Name:** e.g., `Generative AI & LLMs`
   - **Subject Code:** e.g., `AI703`
   - **Academic Year:** e.g., `4th Year`
   - **Semester:** e.g., `Semester 7`
   - **Branch Stream:** Choose `CSE (AI & ML)`, `CSE Core`, or `Both`.
   - **Description:** Brief summary of the curriculum syllabus.
4. Click **"Save Subject"**.
5. The subject now appears in all resource dropdowns and student search filters instantly!

---

## 🎓 6. How to Add CSE Core vs. CSE AI & ML Resources

StudyHub maintains clear departmental demarcation while supporting cross-disciplinary core courses:

- **When uploading a CSE Core material:**
  Set `Department = CSE Core`. This document will appear under CSE Core filters.
- **When uploading an AI/ML specialized material:**
  Set `Department = CSE (AI & ML)`. This will be surfaced to AI & ML students.
- **When uploading shared foundational subjects:**
  Set `Department = Both (Common)`. Subjects like Engineering Maths, Discrete Mathematics, Operating Systems, and DBMS are visible to both branches automatically.

---

## 🔄 7. How to Update or Replace an Existing PDF

If an updated edition of notes or an errata correction is released:

### To Edit Titles, Badges, or Descriptions:
1. Go to **Resource Management**.
2. Find the document row and click the **Pencil icon** (Edit).
3. Modify the title, category, badge, or description and click **"Save Changes"**.

### To Replace the Physical PDF File:
1. Find the document row and click the **Upload icon** (Replace File).
2. Choose the revised `.pdf` file.
3. Click **"Replace File"**.
4. The system automatically deletes the old PDF from disk and saves the new file while preserving the download statistics!

---

## 🗑️ 8. How to Delete a Document

1. Go to **Resource Management**.
2. Find the document and click the **Trash icon** (Delete).
3. Confirm deletion in the prompt.
4. The database record and physical PDF file on disk will both be safely deleted.

---

## 📑 9. How to Manage University PYQs

1. Open **Resource Management** > Click **"+ Upload New Document (PDF)"**.
2. Set **Category** to `Previous Year Paper (PYQ)`.
3. Two specialized PYQ fields will appear:
   - **Exam Year:** e.g., `2024` or `2023`.
   - **Exam Type:** Select `End-Sem`, `Mid-Sem`, or `Supplementary`.
4. Upload the question paper PDF.
5. The document will now appear both under the main **Resources** tab and the dedicated **PYQs Archive** page with semester and year filters.

---

## 📊 10. How to Connect Google Sheets for Feedback

StudyHub supports two Google Sheets integration workflows:

### Method A: Google Apps Script Webhook (Easiest - 2 Minutes)
1. Open [Google Sheets](https://sheets.new) and create a new spreadsheet named `StudyHub Student Feedback`.
2. Click **Extensions** > **Apps Script**.
3. Paste the following script:
   ```javascript
   function doPost(e) {
     var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
     var data = JSON.parse(e.postData.contents);
     sheet.appendRow([
       new Date().toLocaleString(),
       data.name || 'Anonymous',
       data.registrationNumber || 'N/A',
       data.email || 'N/A',
       data.category || 'General',
       data.rating + ' / 5',
       data.message || ''
     ]);
     return ContentService.createTextOutput(JSON.stringify({ status: "success" }))
       .setMimeType(ContentService.MimeType.JSON);
   }
   ```
4. Click **Deploy** > **New Deployment** > Select **Web app**.
5. Set **Execute as:** `Me`, **Who has access:** `Anyone`.
6. Click **Deploy**, authorize access, and copy the Web App URL (`https://script.google.com/macros/s/.../exec`).
7. Open `.env` and set:
   ```env
   GOOGLE_APPS_SCRIPT_URL="https://script.google.com/macros/s/.../exec"
   ```
8. Restart the backend server. Every feedback submission will now append to Google Sheets automatically!

### Method B: Google Cloud Service Account (Google Sheets API v4)
1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Create a project and enable the **Google Sheets API**.
3. Create a **Service Account** under IAM & Admin > Service Accounts.
4. Generate and download a JSON key.
5. Share your Google Sheet with the Service Account email (give `Editor` permission).
6. Fill in `.env`:
   ```env
   GOOGLE_SERVICE_ACCOUNT_EMAIL="your-service-account@project.iam.gserviceaccount.com"
   GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   GOOGLE_SHEET_ID="your_spreadsheet_id_from_url"
   GOOGLE_SHEET_RANGE="Feedback!A:G"
   ```

### Manual Sync Trigger:
Admins can click **"Sync to Google Sheets"** in the **Feedback & Sheets** page at any time to re-sync any pending or failed submissions.
