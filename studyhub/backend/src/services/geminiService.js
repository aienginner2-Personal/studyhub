const fs = require('fs');
const environment = require('../config/environment');
const db = require('../config/db');
const storageService = require('./storageService');
const cloudStorageService = require('./cloudStorageService');

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com';
const INLINE_MAX_BYTES = 14 * 1024 * 1024; // 14 MB inline base64 threshold
const HARD_MAX_BYTES = 50 * 1024 * 1024;   // 50 MB Gemini PDF hard cap

let discoveredModelsCache = { list: [], expiresAt: 0 };

function isAiConfigured() {
  return Boolean(environment.geminiApiKey && environment.geminiApiKey.length > 10);
}

const PREFERRED_MODEL_ORDER = [
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite'
];

function isTextPdfModelCandidate(modelName) {
  const n = (modelName || '').toLowerCase();
  if (!n.includes('gemini')) return false;
  // Exclude non-document/specialized models
  return !/(embedding|imagen|veo|tts|audio|live|image|robotics|computer-use|aqa|deep-research|nano-banana|whisper|transcribe)/i.test(n);
}

function rankModel(name) {
  const lower = name.toLowerCase();
  if (environment.geminiModel && lower === environment.geminiModel.toLowerCase()) return 0;
  const idx = PREFERRED_MODEL_ORDER.findIndex((p) => lower === p || lower.startsWith(p));
  if (idx !== -1) return idx + 1;
  if (lower.includes('hydrogen')) return 20;
  if (lower.includes('flash-lite')) return 25;
  if (lower.includes('flash')) return 30;
  if (lower.includes('pro') || lower.includes('carbon') || lower.includes('neon')) return 60;
  return 50;
}

async function getCandidateModels() {
  const staticFallbacks = [
    environment.geminiModel,
    ...PREFERRED_MODEL_ORDER
  ].filter(Boolean);

  if (discoveredModelsCache.list.length > 0 && Date.now() < discoveredModelsCache.expiresAt) {
    return discoveredModelsCache.list;
  }

  try {
    const resp = await fetch(`${GEMINI_API_BASE}/v1beta/models?pageSize=100`, {
      headers: { 'x-goog-api-key': environment.geminiApiKey },
      signal: AbortSignal.timeout(10000)
    });
    if (resp.ok) {
      const json = await resp.json();
      const liveModels = (json.models || [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => String(m.name || '').replace(/^models\//, '').trim())
        .filter(isTextPdfModelCandidate);

      if (liveModels.length > 0) {
        const sorted = [...new Set(liveModels)].sort((a, b) => rankModel(a) - rankModel(b));
        // Keep top 8 candidates so retries stay snappy
        const top = sorted.slice(0, 8);
        discoveredModelsCache = { list: top, expiresAt: Date.now() + 60 * 60 * 1000 };
        console.log('✅ Discovered live Gemini models:', top.join(', '));
        return top;
      }
    }
  } catch (err) {
    console.warn('Notice discovering live Gemini models:', err.message);
  }

  return [...new Set(staticFallbacks)];
}

async function fetchPdfBuffer(resource) {
  if (!resource) {
    throw new Error('Resource record missing.');
  }

  // 1. Prefer Cloud Storage CDN (Vercel Blob / R2 / Supabase)
  if (cloudStorageService.isCloudPath(resource.file_path)) {
    const directUrl = await cloudStorageService.getDirectDeliveryUrl(resource.file_path, {
      inline: true,
      fileName: `${resource.title || 'document'}.pdf`
    });
    if (directUrl) {
      const resp = await fetch(directUrl, { signal: AbortSignal.timeout(30000) });
      if (!resp.ok) {
        throw new Error(`Failed to fetch PDF from cloud storage (HTTP ${resp.status}).`);
      }
      const arr = await resp.arrayBuffer();
      return Buffer.from(arr);
    }
  }

  // 2. Local disk fallback
  const localPath = storageService.getFilePath(resource.file_name);
  if (localPath && fs.existsSync(localPath)) {
    return fs.readFileSync(localPath);
  }

  // 3. Persistent DB BYTEA/BLOB fallback
  const fileRow = await db.get('SELECT file_data FROM resource_files WHERE resource_id = ?', [resource.id]);
  if (fileRow && fileRow.file_data) {
    return Buffer.isBuffer(fileRow.file_data) ? fileRow.file_data : Buffer.from(fileRow.file_data);
  }

  // 4. Direct HTTP URL fallback
  if (resource.file_path && resource.file_path.startsWith('http')) {
    const resp = await fetch(resource.file_path, { signal: AbortSignal.timeout(30000) });
    if (!resp.ok) {
      throw new Error(`Failed to download PDF (HTTP ${resp.status}).`);
    }
    return Buffer.from(await resp.arrayBuffer());
  }

  throw new Error('PDF file is not available in storage.');
}

async function uploadToGeminiFilesApi(pdfBuffer, displayName) {
  const startRes = await fetch(`${GEMINI_API_BASE}/upload/v1beta/files`, {
    method: 'POST',
    headers: {
      'x-goog-api-key': environment.geminiApiKey,
      'X-Goog-Upload-Protocol': 'resumable',
      'X-Goog-Upload-Command': 'start',
      'X-Goog-Upload-Header-Content-Length': String(pdfBuffer.length),
      'X-Goog-Upload-Header-Content-Type': 'application/pdf',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      file: { display_name: (displayName || 'studyhub-notes.pdf').slice(0, 120) }
    }),
    signal: AbortSignal.timeout(20000)
  });

  if (!startRes.ok) {
    const txt = await startRes.text().catch(() => '');
    throw new Error(`Gemini file upload start failed (HTTP ${startRes.status}): ${txt.slice(0, 200)}`);
  }

  const uploadUrl = startRes.headers.get('x-goog-upload-url');
  if (!uploadUrl) {
    throw new Error('Gemini file upload URL missing from response.');
  }

  const uploadRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Length': String(pdfBuffer.length),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize'
    },
    body: pdfBuffer,
    signal: AbortSignal.timeout(60000)
  });

  if (!uploadRes.ok) {
    const txt = await uploadRes.text().catch(() => '');
    throw new Error(`Gemini file upload failed (HTTP ${uploadRes.status}): ${txt.slice(0, 200)}`);
  }

  const uploadJson = await uploadRes.json();
  let fileInfo = uploadJson.file || uploadJson;

  // Poll briefly if file state is PROCESSING
  for (let i = 0; i < 12 && fileInfo?.state === 'PROCESSING'; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const pollRes = await fetch(`${GEMINI_API_BASE}/v1beta/${fileInfo.name}`, {
      headers: { 'x-goog-api-key': environment.geminiApiKey },
      signal: AbortSignal.timeout(10000)
    });
    if (pollRes.ok) {
      fileInfo = await pollRes.json();
    }
  }

  if (fileInfo?.state === 'FAILED') {
    throw new Error('Gemini could not process this PDF file.');
  }

  return fileInfo;
}

async function deleteGeminiFileQuietly(fileName) {
  if (!fileName) return;
  try {
    await fetch(`${GEMINI_API_BASE}/v1beta/${fileName}`, {
      method: 'DELETE',
      headers: { 'x-goog-api-key': environment.geminiApiKey },
      signal: AbortSignal.timeout(10000)
    });
  } catch (e) {
    // non-fatal cleanup
  }
}

function buildPrompt(resource) {
  const isPyq = resource.category === 'pyq';
  const contextLine = `Title: ${resource.title}\nSubject: ${resource.subject_name} (${resource.subject_code})\nYear/Sem: Year ${resource.year}, Semester ${resource.semester}\nType: ${resource.category.toUpperCase()}`;

  return [
    'You are an expert, friendly B.Tech Computer Science (CSE & AI/ML) tutor helping Indian university (AKTU / BSACET Mathura) students revise fast.',
    contextLine,
    isPyq
      ? 'Analyze this Previous Year Question Paper (PYQ) PDF and produce a clear exam preparation summary highlighting repeated topics, important question patterns, formulas/concepts needed to score well, and a revision checklist.'
      : 'Read this study notes / practical PDF (including any scanned/handwritten pages or diagrams) and explain it in very simple, beginner-friendly English so a student can revise quickly before exams.',
    'Return ONLY a valid JSON object matching this exact structure (no markdown fences, no extra text):',
    JSON.stringify({
      tldr: '2 to 3 crisp, easy sentences summarizing what this PDF covers.',
      keyConcepts: [
        { heading: 'Concept Title', explanation: 'Simple 1 to 2 sentence explanation with example if helpful.' }
      ],
      importantFormulas: [
        'Formula, theorem, syntax rule, or core definition (keep concise; empty array if none).'
      ],
      examPoints: [
        'High-weightage AKTU-style exam point or likely question to prepare.'
      ],
      revisionChecklist: [
        'Short actionable bullet student can tick off before the exam.'
      ],
      difficultyLevel: 'Easy | Moderate | Advanced',
      estimatedReadMins: 4
    }),
    'Rules: Include 4 to 7 keyConcepts, 0 to 8 importantFormulas (write formulas in plain readable Unicode like Φm, ω, √, ^2 instead of raw LaTeX backslashes), 4 to 6 examPoints, and 3 to 5 revisionChecklist items. Stay strictly accurate to the PDF content. Do not invent facts not in the document.'
  ].join('\n\n');
}

function normalizeSummary(rawText) {
  let cleaned = String(rawText || '').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    // Attempt extracting JSON block if model wrapped prose around it
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    } else {
      throw new Error('AI returned an unexpected format. Please try again.');
    }
  }

  const normalizeStringList = (arr, limit = 8) =>
    Array.isArray(arr)
      ? arr.map((x) => String(x || '').trim()).filter(Boolean).slice(0, limit)
      : [];

  const keyConcepts = Array.isArray(parsed.keyConcepts)
    ? parsed.keyConcepts
        .map((c) => ({
          heading: String(c?.heading || c?.title || 'Key Topic').trim(),
          explanation: String(c?.explanation || c?.detail || c?.summary || '').trim()
        }))
        .filter((c) => c.explanation)
        .slice(0, 8)
    : [];

  const rawDiff = String(parsed.difficultyLevel || 'Moderate').trim();
  const difficultyLevel = ['Easy', 'Moderate', 'Advanced'].includes(rawDiff) ? rawDiff : 'Moderate';
  const estMins = Math.min(20, Math.max(1, parseInt(parsed.estimatedReadMins, 10) || 4));

  return {
    tldr: String(parsed.tldr || 'Concise summary generated from your uploaded PDF.').trim(),
    keyConcepts,
    importantFormulas: normalizeStringList(parsed.importantFormulas, 8),
    examPoints: normalizeStringList(parsed.examPoints, 7),
    revisionChecklist: normalizeStringList(parsed.revisionChecklist, 6),
    difficultyLevel,
    estimatedReadMins: estMins
  };
}

function buildQuizPrompt(resource, questionCount = 10, difficulty = 'Mixed') {
  const unitTag = resource.unit_number ? `Unit ${resource.unit_number}` : 'Full Document';
  const contextLine = `Title: ${resource.title}\nSubject: ${resource.subject_name} (${resource.subject_code})\nUnit: ${unitTag}\nYear/Sem: Year ${resource.year}, Semester ${resource.semester}`;
  const diffInstruction = ['Easy', 'Moderate', 'Hard'].includes(difficulty)
    ? `Make MOST questions ${difficulty} difficulty level tailored for focused exam practice.`
    : 'Include a balanced mix of Easy (30%), Moderate (50%), and Hard (20%) conceptual and formula-based questions.';

  return [
    'You are an experienced B.Tech Computer Science (CSE & AI/ML) professor creating a conceptual Unit-wise MCQ Quiz for Indian university (AKTU / BSACET Mathura) students.',
    contextLine,
    `Read this PDF carefully (including scanned/handwritten pages, formulas, or diagrams) and generate EXACTLY ${questionCount} high-quality multiple-choice questions strictly based on the PDF content.`,
    `${diffInstruction} Avoid trivial or ambiguous questions. Vary question topics across the entire PDF so repeat quiz generations cover fresh concepts.`,
    'Return ONLY a valid JSON object matching this exact structure (no markdown fences, no extra prose):',
    JSON.stringify({
      title: `${resource.subject_code} ${unitTag} Quiz`,
      questions: [
        {
          question: 'Clear, unambiguous MCQ question stem?',
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctIndex: 0,
          explanation: 'Simple 1 to 2 sentence explanation of why this option is correct.',
          difficulty: 'Easy | Moderate | Hard'
        }
      ]
    }),
    `Rules: Generate strictly ${questionCount} questions. Every question MUST have exactly 4 distinct options, a valid correctIndex (0, 1, 2, or 3), and a clear beginner-friendly explanation. Write formulas cleanly in plain Unicode (e.g. Φm, ω, K = V2/V1, ^2) instead of raw LaTeX backslashes.`
  ].join('\n\n');
}

function normalizeQuiz(rawText, resource, fallbackCount = 10) {
  let cleaned = String(rawText || '').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  }

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    } else {
      throw new Error('AI returned an unexpected quiz format. Please try again.');
    }
  }

  const rawQuestions = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.questions) ? parsed.questions : []);
  const questions = rawQuestions
    .map((q, idx) => {
      const options = Array.isArray(q?.options)
        ? q.options.map((o) => String(o || '').trim()).filter(Boolean).slice(0, 4)
        : [];
      const rawCorrect = parseInt(q?.correctIndex ?? q?.answerIndex ?? q?.correct_index, 10);
      const correctIndex = (!Number.isNaN(rawCorrect) && rawCorrect >= 0 && rawCorrect < options.length) ? rawCorrect : 0;
      const rawDiff = String(q?.difficulty || 'Moderate').trim();
      const difficulty = ['Easy', 'Moderate', 'Hard'].includes(rawDiff) ? rawDiff : 'Moderate';
      return {
        id: idx + 1,
        question: String(q?.question || '').trim(),
        options,
        correctIndex,
        explanation: String(q?.explanation || 'Review the corresponding concept in the uploaded PDF notes.').trim(),
        difficulty
      };
    })
    .filter((q) => q.question.length > 5 && q.options.length === 4)
    .slice(0, 20);

  if (questions.length < 3) {
    throw new Error('AI could not extract enough valid MCQ questions from this PDF. Try a different PDF or retry.');
  }

  const unitLabel = resource.unit_number ? `Unit ${resource.unit_number}` : resource.title;
  return {
    title: String(parsed?.title || `${resource.subject_code} ${unitLabel} Quiz`).trim().slice(0, 200),
    questions,
    questionCount: questions.length || fallbackCount
  };
}

/**
 * Shared PDF -> Gemini generateContent helper (inline <= 14 MB, Files API up to 50 MB)
 */
async function callGeminiWithPdf(resource, prompt, normalizer, { maxOutputTokens = 4096, temperature = 0.3 } = {}) {
  if (!isAiConfigured()) {
    const err = new Error('AI service is not configured yet. Please add GEMINI_API_KEY in Render Environment Variables.');
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const pdfBuffer = await fetchPdfBuffer(resource);
  if (!pdfBuffer || pdfBuffer.length === 0) {
    throw new Error('PDF file appears empty.');
  }
  if (pdfBuffer.length > HARD_MAX_BYTES) {
    const err = new Error('This PDF is larger than 50 MB, which exceeds Gemini free-tier PDF limits.');
    err.code = 'PDF_TOO_LARGE';
    throw err;
  }

  let uploadedGeminiFile = null;
  let pdfPart;

  try {
    if (pdfBuffer.length <= INLINE_MAX_BYTES) {
      pdfPart = {
        inlineData: {
          mimeType: 'application/pdf',
          data: pdfBuffer.toString('base64')
        }
      };
    } else {
      uploadedGeminiFile = await uploadToGeminiFilesApi(pdfBuffer, resource.file_name || resource.title);
      pdfPart = {
        fileData: {
          mimeType: 'application/pdf',
          fileUri: uploadedGeminiFile.uri
        }
      };
    }

    const models = await getCandidateModels();
    let lastError = null;
    let sawQuotaError = false;

    for (const model of models) {
      try {
        const resp = await fetch(`${GEMINI_API_BASE}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST',
          headers: {
            'x-goog-api-key': environment.geminiApiKey,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [pdfPart, { text: prompt }]
              }
            ],
            generationConfig: {
              temperature,
              maxOutputTokens,
              responseMimeType: 'application/json'
            }
          }),
          signal: AbortSignal.timeout(28000)
        });

        if (resp.status === 429) {
          sawQuotaError = true;
          lastError = new Error(`Model ${model} quota busy (429).`);
          continue;
        }

        if (!resp.ok) {
          const errBody = await resp.text().catch(() => '');
          if (
            resp.status === 404 ||
            (resp.status === 400 && /model|not found|not supported|response_mime_type|json/i.test(errBody)) ||
            (resp.status === 403 && /model|billing|tier|quota/i.test(errBody))
          ) {
            lastError = new Error(`Model ${model} unavailable (${resp.status}).`);
            continue;
          }
          if (resp.status === 401 || resp.status === 403) {
            const authErr = new Error('Invalid GEMINI_API_KEY or permission denied. Please verify your key in Google AI Studio.');
            authErr.code = 'AI_AUTH_ERROR';
            authErr.status = 502;
            throw authErr;
          }
          lastError = new Error(`Gemini API returned HTTP ${resp.status}: ${errBody.slice(0, 180)}`);
          continue;
        }

        const data = await resp.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const textPart = parts.find((p) => !p.thought && typeof p.text === 'string') || parts.find((p) => typeof p.text === 'string');

        if (!textPart?.text) {
          const finishReason = data?.candidates?.[0]?.finishReason || 'empty';
          lastError = new Error(`Gemini returned empty output (${finishReason}).`);
          continue;
        }

        const result = normalizer(textPart.text);
        return { result, modelUsed: model };
      } catch (innerErr) {
        if (innerErr.code === 'AI_AUTH_ERROR') {
          throw innerErr;
        }
        lastError = innerErr;
      }
    }

    if (sawQuotaError) {
      const qErr = new Error('Gemini free-tier quota is temporarily busy across available models. Please try again in 30–60 seconds.');
      qErr.code = 'AI_QUOTA_BUSY';
      qErr.status = 429;
      throw qErr;
    }

    throw lastError || new Error('Failed to generate AI content with available Gemini models.');
  } finally {
    if (uploadedGeminiFile?.name) {
      await deleteGeminiFileQuietly(uploadedGeminiFile.name);
    }
  }
}

/**
 * Generates a structured JSON summary of a PDF resource using Google Gemini API.
 */
async function summarizePdfResource(resource) {
  const { result, modelUsed } = await callGeminiWithPdf(
    resource,
    buildPrompt(resource),
    normalizeSummary,
    { maxOutputTokens: 4096, temperature: 0.3 }
  );
  return { summary: result, modelUsed };
}

/**
 * Generates 5-15 unit-wise MCQ quiz questions from a PDF resource using Google Gemini API.
 */
async function generateQuizFromPdfResource(resource, questionCount = 10, difficulty = 'Mixed') {
  const clampedCount = Math.min(15, Math.max(5, parseInt(questionCount, 10) || 10));
  const safeDiff = ['Easy', 'Moderate', 'Hard', 'Mixed'].includes(difficulty) ? difficulty : 'Mixed';
  const { result, modelUsed } = await callGeminiWithPdf(
    resource,
    buildQuizPrompt(resource, clampedCount, safeDiff),
    (raw) => normalizeQuiz(raw, resource, clampedCount),
    { maxOutputTokens: clampedCount >= 12 ? 6144 : 4096, temperature: safeDiff === 'Mixed' ? 0.55 : 0.45 }
  );
  return { quiz: result, modelUsed };
}

module.exports = {
  isAiConfigured,
  summarizePdfResource,
  generateQuizFromPdfResource
};
