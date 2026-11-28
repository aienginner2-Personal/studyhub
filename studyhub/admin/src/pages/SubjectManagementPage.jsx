import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import { Layers, Plus, Trash2, Edit2, Search, X, CheckCircle } from 'lucide-react';

export default function SubjectManagementPage() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    id: '',
    code: '',
    name: '',
    year: '2',
    semester: '3',
    department: 'both',
    description: ''
  });

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getSubjects();
      if (res.success) setSubjects(res.subjects);
    } catch (err) {
      console.error('Failed to load subjects:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.createSubject(formData);
      if (res.success) {
        setIsAddModalOpen(false);
        setFormData({
          id: '',
          code: '',
          name: '',
          year: '2',
          semester: '3',
          department: 'both',
          description: ''
        });
        loadSubjects();
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingSubject) return;
    try {
      const res = await adminApi.updateSubject(editingSubject.id, editingSubject);
      if (res.success) {
        setEditingSubject(null);
        loadSubjects();
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteSubject = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete subject "${name}"?`)) return;
    try {
      const res = await adminApi.deleteSubject(id);
      if (res.success) {
        loadSubjects();
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-forest">Curriculum &amp; Subject Management</h2>
          <p className="text-xs text-forest/60">
            Dynamically add new subjects, curriculum codes, and academic years without editing source code.
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-sage hover:bg-sage-dark text-alabaster font-semibold text-xs flex items-center gap-2 shadow-xs transition-colors self-start"
        >
          <Plus className="w-4 h-4" />
          Add New Subject
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-[#CBD5CE]/60 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-forest/60">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-sage border-t-transparent mb-2"></div>
            <p className="text-xs">Loading subjects...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-palesage/60 border-b border-[#CBD5CE]/40 text-forest/70 uppercase tracking-wider text-[11px] font-bold">
                <tr>
                  <th className="py-3 px-4">Subject Code</th>
                  <th className="py-3 px-4">Subject Name</th>
                  <th className="py-3 px-4">Year &amp; Sem</th>
                  <th className="py-3 px-4">Branch</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5CE]/20 text-forest">
                {subjects.map((s) => (
                  <tr key={s.id} className="hover:bg-palesage/30 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-sage">{s.code}</td>
                    <td className="py-3.5 px-4 font-semibold">{s.name}</td>
                    <td className="py-3.5 px-4 font-mono">Year {s.year} • Sem {s.semester}</td>
                    <td className="py-3.5 px-4 uppercase font-mono text-[11px]">{s.department}</td>
                    <td className="py-3.5 px-4 text-forest/70 max-w-sm truncate">{s.description || 'N/A'}</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setEditingSubject({ ...s })}
                          className="p-1.5 text-forest/60 hover:text-sage hover:bg-palesage rounded-lg"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSubject(s.id, s.name)}
                          className="p-1.5 text-forest/60 hover:text-terracotta hover:bg-terracotta/10 rounded-lg"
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

      {/* Add Subject Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#CBD5CE]/60 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#CBD5CE]/40">
              <h3 className="font-bold text-forest text-base">Add New Subject</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1 text-forest/50">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">Subject Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Distributed Systems"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Subject Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS702"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase(), id: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#CBD5CE] font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Branch *</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                  >
                    <option value="both">Both Streams</option>
                    <option value="cse">CSE Core</option>
                    <option value="aiml">CSE (AI &amp; ML)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Academic Year</label>
                  <select
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                  >
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Semester</label>
                  <select
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Key topics and curriculum overview..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#CBD5CE] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold"
                >
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Subject Modal */}
      {editingSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#CBD5CE]/60 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#CBD5CE]/40">
              <h3 className="font-bold text-forest text-base">Edit Subject: {editingSubject.code}</h3>
              <button onClick={() => setEditingSubject(null)} className="p-1 text-forest/50">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-forest mb-1">Subject Name</label>
                <input
                  type="text"
                  required
                  value={editingSubject.name}
                  onChange={(e) => setEditingSubject({ ...editingSubject, name: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Year</label>
                  <select
                    value={editingSubject.year}
                    onChange={(e) => setEditingSubject({ ...editingSubject, year: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                  >
                    <option value="1">1st Year</option>
                    <option value="2">2nd Year</option>
                    <option value="3">3rd Year</option>
                    <option value="4">4th Year</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-forest mb-1">Semester</label>
                  <select
                    value={editingSubject.semester}
                    onChange={(e) => setEditingSubject({ ...editingSubject, semester: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(s => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingSubject.description || ''}
                  onChange={(e) => setEditingSubject({ ...editingSubject, description: e.target.value })}
                  className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#CBD5CE]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingSubject(null)}
                  className="px-4 py-2 rounded-xl border border-[#CBD5CE] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sage hover:bg-sage-dark text-alabaster text-xs font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
