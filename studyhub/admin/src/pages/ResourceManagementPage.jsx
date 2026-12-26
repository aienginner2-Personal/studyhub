import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { adminApi } from '../services/adminApi';
import QuizGeneratorModal from '../components/QuizGeneratorModal';
import { 
  BookOpen, Plus, Search, Filter, Trash2, Edit3, 
  Upload, FileText, Download, CheckCircle, AlertCircle, X, RefreshCw, HardDrive, Sparkles
} from 'lucide-react';

export default function ResourceManagementPage() {
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [storageInfo, setStorageInfo] = useState(null);
  const [migrating, setMigrating] = useState(false);
  const [migrationMsg, setMigrationMsg] = useState('');

  // Filters
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedUnit, setSelectedUnit] = useState('all');
  const [search, setSearch] = useState('');

  // Modals
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [replacingResource, setReplacingResource] = useState(null);
  const [quizResource, setQuizResource] = useState(null);
  const [quizMap, setQuizMap] = useState({});
  const [resourceToDelete, setResourceToDelete] = useState(null);

  // Upload Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    year: '2',
    semester: '3',
    department: 'both',
    subject_id: '',
    category: 'notes',
    unit_number: '',
    badge: '',
    exam_year: '',
    exam_type: ''
  });
  const [fileToUpload, setFileToUpload] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [resList, subList, storageRes, quizListRes] = await Promise.all([
        adminApi.getResources({
          year: selectedYear,
          department: selectedDept,
          category: selectedCategory,
          unit: selectedUnit,
          search
        }),
        adminApi.getSubjects(),
        adminApi.getStorageStatus().catch(() => null),
        adminApi.getQuizzes().catch(() => null)
      ]);
      if (quizListRes && quizListRes.success && Array.isArray(quizListRes.quizzes)) {
        const map = {};
        for (const q of quizListRes.quizzes) {
          map[q.resource_id] = q;
        }
        setQuizMap(map);
      }
      if (storageRes && storageRes.success && storageRes.storage) {
        setStorageInfo(storageRes.storage);
      }
      if (resList.success) setResources(resList.resources);
      if (subList.success) {
        setSubjects(subList.subjects);
        if (subList.subjects.length > 0 && !formData.subject_id) {
          setFormData(prev => ({ ...prev, subject_id: subList.subjects[0].id }));
        }
      }
    } catch (err) {
      console.error('Error loading resources:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [selectedYear, selectedDept, selectedCategory, selectedUnit, search]);

  // Handle Neon -> Cloudflare R2 Batch Migration
  const handleMigrateToR2 = async () => {
    setMigrating(true);
    setMigrationMsg('');
    try {
      const res = await adminApi.migrateNeonToR2();
      setMigrationMsg(res.message || 'Migration completed.');
      loadData();
    } catch (err) {
      setMigrationMsg('Migration failed: ' + err.message);
    } finally {
      setMigrating(false);
    }
  };

  // Handle Create / Upload Resource
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!fileToUpload) {
      setFormError('Please select a PDF document to upload.');
      return;
    }

    setFormLoading(true);
    try {
      const data = new FormData();
      data.append('title', formData.title);
      data.append('description', formData.description);
      data.append('year', formData.year);
      data.append('semester', formData.semester);
      data.append('department', formData.department);
      data.append('subject_id', formData.subject_id);
      data.append('category', formData.category);
      if (formData.unit_number) data.append('unit_number', formData.unit_number);
      if (formData.badge) data.append('badge', formData.badge);
      if (formData.exam_year) data.append('exam_year', formData.exam_year);
      if (formData.exam_type) data.append('exam_type', formData.exam_type);
      data.append('pdf', fileToUpload);

      const res = await adminApi.createResource(data);
      if (res.success) {
        setIsUploadModalOpen(false);
        setFileToUpload(null);
        setFormData({
          title: '',
          description: '',
          year: '2',
          semester: '3',
          department: 'both',
          subject_id: subjects[0]?.id || '',
          category: 'notes',
          unit_number: '',
          badge: '',
          exam_year: '',
          exam_type: ''
        });
        loadData();
      } else {
        setFormError(res.message || 'Upload failed.');
      }
    } catch (err) {
      setFormError(err.message || 'Upload error.');
    } finally {
      setFormLoading(false);
    }
  };

  // Handle Edit Metadata Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingResource) return;
    setFormLoading(true);
    try {
      const res = await adminApi.updateResource(editingResource.id, {
        title: editingResource.title,
        description: editingResource.description,
        year: editingResource.year,
        semester: editingResource.semester,
        department: editingResource.department,
        category: editingResource.category,
        unit_number: editingResource.unit_number || '',
        badge: editingResource.badge,
        exam_year: editingResource.exam_year,
        exam_type: editingResource.exam_type
      });
      if (res.success) {
        setEditingResource(null);
        loadData();
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  // Handle Replace PDF File
  const handleReplaceFileSubmit = async (e) => {
    e.preventDefault();
    if (!replacingResource || !fileToUpload) {
      alert('Please select a replacement PDF file.');
      return;
    }
    setFormLoading(true);
    try {
      const data = new FormData();
      data.append('pdf', fileToUpload);
      const res = await adminApi.replaceResourceFile(replacingResource.id, data);
      if (res.success) {
        setReplacingResource(null);
        setFileToUpload(null);
        loadData();
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  // Handle Delete Resource
  const handleDeleteConfirm = async () => {
    if (!resourceToDelete) return;
    try {
      const res = await adminApi.deleteResource(resourceToDelete.id);
      if (res.success) {
        setResourceToDelete(null);
        loadData();
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-forest">Resource Management</h2>
          <p className="text-xs text-forest/60">
            Upload PDF notes, practical files, assignments, and PYQs directly without editing source code.
          </p>
        </div>
        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="px-4 py-2.5 rounded-xl btn-3d-sage font-bold text-xs flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          Upload New Document (PDF)
        </button>
      </div>

      {/* Cloud Storage (Vercel Blob / R2 / Supabase vs Neon DB) Status Banner */}
      {storageInfo && (
        <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          storageInfo.cloudConfigured
            ? 'bg-palesage/60 border-sage/30'
            : 'bg-white border-[#CBD5CE]/70'
        }`}>
          <div className="flex items-start gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              storageInfo.cloudConfigured ? 'bg-sage/15 text-sage' : 'bg-terracotta/10 text-terracotta'
            }`}>
              <HardDrive className="w-4 h-4" />
            </div>
            <div className="text-xs space-y-0.5">
              <p className="font-bold text-forest">
                {storageInfo.cloudConfigured
                  ? `Fast Cloud CDN Active: ${storageInfo.providerLabel || storageInfo.provider}`
                  : 'PDF Storage: Neon PostgreSQL (Add BLOB_READ_WRITE_TOKEN from Vercel Blob in Render for 1-2s CDN speed — No Card Required!)'}
              </p>
              <p className="text-forest/70">
                {storageInfo.cloudMigratedCount ?? storageInfo.r2MigratedCount ?? 0} on Cloud CDN • {storageInfo.neonPendingCount ?? 0} in Neon DB
                {migrationMsg ? ` — ${migrationMsg}` : ''}
              </p>
            </div>
          </div>

          {storageInfo.cloudConfigured && storageInfo.neonPendingCount > 0 && (
            <button
              onClick={handleMigrateToR2}
              disabled={migrating}
              className="px-3.5 py-2 rounded-xl bg-sage hover:bg-sage-dark disabled:opacity-60 text-alabaster text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${migrating ? 'animate-spin' : ''}`} />
              {migrating ? 'Migrating PDFs...' : `Migrate ${storageInfo.neonPendingCount} PDFs to Cloud CDN`}
            </button>
          )}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl glass-3d grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-forest/40" />
          <input
            type="text"
            placeholder="Search document title or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
          />
        </div>

        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
        >
          <option value="all">All Academic Years</option>
          <option value="1">1st Year</option>
          <option value="2">2nd Year</option>
          <option value="3">3rd Year</option>
          <option value="4">4th Year</option>
        </select>

        <select
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
        >
          <option value="all">All Branches</option>
          <option value="both">Common (Both)</option>
          <option value="cse">CSE Core</option>
          <option value="aiml">CSE (AI &amp; ML)</option>
        </select>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
        >
          <option value="all">All Categories</option>
          <option value="notes">Notes (PDF)</option>
          <option value="practical">Practical Files</option>
          <option value="assignment">Assignments</option>
          <option value="important_questions">Important Questions</option>
          <option value="pyq">PYQs</option>
          <option value="other">Other Materials</option>
        </select>

        <select
          value={selectedUnit}
          onChange={(e) => setSelectedUnit(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
        >
          <option value="all">All Units</option>
          <option value="1">Unit 1</option>
          <option value="2">Unit 2</option>
          <option value="3">Unit 3</option>
          <option value="4">Unit 4</option>
          <option value="5">Unit 5</option>
          <option value="unassigned">Untagged / General</option>
        </select>
      </div>

      {/* Resource Table */}
      <div className="surface-3d rounded-3xl overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-forest/60">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-sage border-t-transparent mb-2"></div>
            <p className="text-xs">Loading resources...</p>
          </div>
        ) : resources.length === 0 ? (
          <div className="py-20 text-center text-forest/60 p-6 space-y-2">
            <BookOpen className="w-10 h-10 text-forest/30 mx-auto" />
            <p className="font-bold text-sm">No resources match the selected filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-palesage/60 border-b border-[#CBD5CE]/40 text-forest/70 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3 pl-4 pr-2.5">Document</th>
                  <th className="py-3 px-2.5">Subject</th>
                  <th className="py-3 px-2.5">Year / Unit</th>
                  <th className="py-3 px-2.5">Type</th>
                  <th className="py-3 px-2.5 text-center">DL</th>
                  <th className="py-3 pl-2.5 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5CE]/20 text-forest">
                {resources.map((res) => (
                  <tr key={res.id} className="hover:bg-palesage/30 transition-colors">
                    <td className="py-3 pl-4 pr-2.5 max-w-[230px]">
                      <div className="font-semibold truncate" title={res.title}>
                        {res.title}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-forest/55 font-mono">
                        <span>{res.file_size}</span>
                        {res.badge && (
                          <span className="px-1.5 py-0.5 rounded-full bg-terracotta/15 text-terracotta font-sans font-bold">
                            {res.badge}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-2.5 max-w-[180px]">
                      <div className="font-mono text-sage font-bold text-[11px]">{res.subject_code}</div>
                      <div className="text-[11px] text-forest/70 truncate" title={res.subject_name}>
                        {res.subject_name}
                      </div>
                    </td>
                    <td className="py-3 px-2.5 whitespace-nowrap">
                      <div className="font-mono text-[11px] font-semibold">
                        Y{res.year}•S{res.semester}{' '}
                        <span className="uppercase text-forest/50 text-[10px]">{res.department}</span>
                      </div>
                      <div className="mt-0.5">
                        {res.unit_number ? (
                          <span className="px-1.5 py-0.5 rounded-full bg-sage/15 text-sage-dark font-bold text-[10px]">
                            Unit {res.unit_number}
                          </span>
                        ) : (
                          <span className="text-[10px] text-forest/40">General</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-2.5 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-palesage text-forest font-semibold text-[10px] uppercase">
                        {res.category}
                      </span>
                    </td>
                    <td className="py-3 px-2.5 font-mono font-bold text-sage text-center">
                      {res.downloads_count}
                    </td>
                    <td className="py-3 pl-2.5 pr-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setQuizResource(res)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors border whitespace-nowrap ${
                            quizMap[res.id]
                              ? quizMap[res.id].is_published
                                ? 'bg-sage/15 border-sage/40 text-sage-dark hover:bg-sage/25'
                                : 'bg-amber-500/15 border-amber-500/40 text-amber-900'
                              : 'bg-white border-[#CBD5CE] text-forest/75 hover:text-sage hover:border-sage/50'
                          }`}
                          title={quizMap[res.id] ? 'Review or Edit AI Quiz' : 'Generate AI Quiz from this PDF'}
                        >
                          <Sparkles className="w-3 h-3" />
                          {quizMap[res.id] ? `${quizMap[res.id].question_count}Q` : 'AI Quiz'}
                        </button>
                        <button
                          onClick={() => setEditingResource({ ...res })}
                          className="p-1.5 text-forest/60 hover:text-sage hover:bg-palesage rounded-lg transition-colors"
                          title="Edit Document Info"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setReplacingResource(res)}
                          className="p-1.5 text-forest/60 hover:text-sage hover:bg-palesage rounded-lg transition-colors"
                          title="Replace PDF File"
                        >
                          <Upload className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setResourceToDelete(res)}
                          className="p-1.5 text-forest/60 hover:text-terracotta hover:bg-terracotta/10 rounded-lg transition-colors"
                          title="Delete Resource"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: UPLOAD NEW RESOURCE */}
      {isUploadModalOpen && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-forest/55 backdrop-blur-[2px] animate-fadeIn"
          onClick={(e) => { if (e.target === e.currentTarget && !formLoading) { setIsUploadModalOpen(false); setFileToUpload(null); setFormError(''); } }}
        >
          <div className="bg-white rounded-3xl shadow-2xl border border-[#CBD5CE]/60 max-w-xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            
            <div className="p-5 bg-palesage border-b border-[#CBD5CE]/40 flex items-center justify-between">
              <h3 className="font-bold text-forest text-base flex items-center gap-2">
                <Upload className="w-4 h-4 text-sage" />
                Upload New Educational Material
              </h3>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1 text-forest/50 hover:text-forest"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-terracotta/10 border border-terracotta/20 text-xs text-terracotta-dark">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Data Structures Handwritten Notes (Units 1-5)"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">
                  Description / Topic Highlights
                </label>
                <textarea
                  rows={2}
                  placeholder="Brief summary of syllabus modules and topics covered..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Year *</label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE] bg-white"
                  >
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Semester *</label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE] bg-white"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                      <option key={s} value={s}>Sem {s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Department *</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE] bg-white"
                  >
                    <option value="both">Both (Common)</option>
                    <option value="cse">CSE Core</option>
                    <option value="aiml">CSE (AI &amp; ML)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Subject *</label>
                  <select
                    value={formData.subject_id}
                    onChange={(e) => setFormData({ ...formData, subject_id: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE] bg-white"
                  >
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>[{s.code}] {s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE] bg-white"
                  >
                    <option value="notes">Notes (PDF)</option>
                    <option value="practical">Practical File (PDF)</option>
                    <option value="assignment">Assignment</option>
                    <option value="important_questions">Important Questions</option>
                    <option value="pyq">Previous Year Paper (PYQ)</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              {/* PYQ Specific fields */}
              {formData.category === 'pyq' && (
                <div className="grid grid-cols-2 gap-3 p-3 bg-palesage/50 rounded-xl border border-[#CBD5CE]/40">
                  <div>
                    <label className="block text-[11px] font-semibold text-forest mb-1">Exam Year</label>
                    <input
                      type="number"
                      placeholder="e.g. 2024"
                      value={formData.exam_year}
                      onChange={(e) => setFormData({ ...formData, exam_year: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-forest mb-1">Exam Type</label>
                    <select
                      value={formData.exam_type}
                      onChange={(e) => setFormData({ ...formData, exam_type: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE] bg-white"
                    >
                      <option value="End-Sem">End-Sem</option>
                      <option value="Mid-Sem">Mid-Sem</option>
                      <option value="Supplementary">Supplementary</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Unit (Optional — for Unit-wise filter &amp; Quizzes)</label>
                  <select
                    value={formData.unit_number}
                    onChange={(e) => setFormData({ ...formData, unit_number: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE] bg-white"
                  >
                    <option value="">General / Full Subject</option>
                    <option value="1">Unit 1</option>
                    <option value="2">Unit 2</option>
                    <option value="3">Unit 3</option>
                    <option value="4">Unit 4</option>
                    <option value="5">Unit 5</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Badge (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. High Yield, Lab Manual, Formula Sheet"
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white"
                  />
                </div>
              </div>

              {/* PDF File Input */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-forest mb-1">Attach PDF Document *</label>
                <input
                  type="file"
                  required
                  accept=".pdf,application/pdf"
                  onChange={(e) => setFileToUpload(e.target.files[0])}
                  className="w-full text-xs text-forest file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-palesage file:text-forest hover:file:bg-palesage/80"
                />
              </div>

              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#CBD5CE]/40">
                <div className="text-[11px] text-sage-dark font-medium">
                  {formLoading ? 'Uploading PDF to Vercel Blob CDN... please keep this tab open.' : ''}
                </div>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={formLoading}
                    onClick={() => { setIsUploadModalOpen(false); setFileToUpload(null); setFormError(''); }}
                    className="px-4 py-2 rounded-xl border border-[#CBD5CE] text-xs font-semibold text-forest hover:bg-palesage disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="px-5 py-2 rounded-xl bg-sage hover:bg-sage-dark disabled:opacity-70 text-alabaster text-xs font-semibold shadow-xs inline-flex items-center gap-2"
                  >
                    {formLoading && <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                    {formLoading ? 'Uploading...' : 'Upload & Publish'}
                  </button>
                </div>
              </div>
            </form>

          </div>
        </div>,
        document.body
      )}

      {/* MODAL 2: EDIT METADATA */}
      {editingResource && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-forest/55 backdrop-blur-[2px] animate-fadeIn"
          onClick={(e) => { if (e.target === e.currentTarget && !formLoading) setEditingResource(null); }}
        >
          <div className="bg-white rounded-3xl shadow-2xl border border-[#CBD5CE]/60 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#CBD5CE]/40">
              <h3 className="font-bold text-forest text-base">Edit Resource Details</h3>
              <button onClick={() => setEditingResource(null)} className="p-1 text-forest/50">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={editingResource.title}
                  onChange={(e) => setEditingResource({ ...editingResource, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingResource.description || ''}
                  onChange={(e) => setEditingResource({ ...editingResource, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#CBD5CE]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Category</label>
                  <select
                    value={editingResource.category}
                    onChange={(e) => setEditingResource({ ...editingResource, category: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                  >
                    <option value="notes">Notes</option>
                    <option value="practical">Practical</option>
                    <option value="assignment">Assignment</option>
                    <option value="important_questions">Important Questions</option>
                    <option value="pyq">PYQ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Unit</label>
                  <select
                    value={editingResource.unit_number || ''}
                    onChange={(e) => setEditingResource({ ...editingResource, unit_number: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                  >
                    <option value="">General</option>
                    <option value="1">Unit 1</option>
                    <option value="2">Unit 2</option>
                    <option value="3">Unit 3</option>
                    <option value="4">Unit 4</option>
                    <option value="5">Unit 5</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Badge</label>
                  <input
                    type="text"
                    value={editingResource.badge || ''}
                    onChange={(e) => setEditingResource({ ...editingResource, badge: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingResource(null)}
                  className="px-4 py-2 rounded-xl border border-[#CBD5CE] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-5 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold"
                >
                  {formLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 3: REPLACE PDF FILE */}
      {replacingResource && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-forest/55 backdrop-blur-[2px] animate-fadeIn"
          onClick={(e) => { if (e.target === e.currentTarget && !formLoading) { setReplacingResource(null); setFileToUpload(null); } }}
        >
          <div className="bg-white rounded-3xl shadow-2xl border border-[#CBD5CE]/60 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#CBD5CE]/40">
              <h3 className="font-bold text-forest text-base">Replace PDF File</h3>
              <button onClick={() => setReplacingResource(null)} className="p-1 text-forest/50">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-forest/70">
              Uploading a new PDF will safely replace the existing file on storage for <strong>{replacingResource.title}</strong>.
            </p>

            <form onSubmit={handleReplaceFileSubmit} className="space-y-4">
              <input
                type="file"
                required
                accept=".pdf,application/pdf"
                onChange={(e) => setFileToUpload(e.target.files[0])}
                className="w-full text-xs text-forest file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-palesage file:text-forest"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReplacingResource(null)}
                  className="px-4 py-2 rounded-xl border border-[#CBD5CE] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-5 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold"
                >
                  {formLoading ? 'Uploading...' : 'Replace File'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 4: DELETE CONFIRMATION */}
      {resourceToDelete && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-forest/55 backdrop-blur-[2px] animate-fadeIn"
          onClick={(e) => { if (e.target === e.currentTarget) setResourceToDelete(null); }}
        >
          <div className="bg-white rounded-3xl shadow-2xl border border-[#CBD5CE]/60 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-forest">Delete Resource?</h3>
            <p className="text-xs text-forest/70">
              Are you sure you want to permanently delete <strong>{resourceToDelete.title}</strong>? The PDF file will be removed from disk.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setResourceToDelete(null)}
                className="py-2 px-4 rounded-xl border border-[#CBD5CE] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="py-2 px-4 rounded-xl bg-terracotta hover:bg-terracotta-dark text-alabaster text-xs font-semibold"
              >
                Delete Resource
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 5: AI UNIT QUIZ GENERATOR & REVIEW */}
      {quizResource && (
        <QuizGeneratorModal
          resource={quizResource}
          onClose={() => setQuizResource(null)}
          onSaved={loadData}
        />
      )}

    </div>
  );
}
