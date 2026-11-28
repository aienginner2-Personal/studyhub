import React, { useState, useEffect } from 'react';
import { adminApi } from '../services/adminApi';
import { 
  Users, Search, Filter, Trash2, CheckCircle, XCircle, 
  AlertTriangle, ShieldCheck 
} from 'lucide-react';

export default function StudentManagementPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [year, setYear] = useState('all');
  const [status, setStatus] = useState('all');

  // Deletion Confirmation Modal State
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getStudents({
        search,
        department,
        year,
        status
      });
      if (res.success && res.students) {
        setStudents(res.students);
      }
    } catch (err) {
      console.error('Failed to load students:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchStudents, 200);
    return () => clearTimeout(timer);
  }, [search, department, year, status]);

  // Toggle Account Status (active <-> inactive)
  const handleToggleStatus = async (student) => {
    const newStatus = student.account_status === 'active' ? 'inactive' : 'active';
    try {
      const res = await adminApi.updateStudentStatus(student.id, newStatus);
      if (res.success) {
        setStudents(prev => prev.map(s => s.id === student.id ? { ...s, account_status: newStatus } : s));
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert('Error updating status: ' + err.message);
    }
  };

  // Confirm and Execute Deletion
  const handleDeleteConfirm = async () => {
    if (!studentToDelete) return;
    setIsDeleting(true);
    try {
      const res = await adminApi.deleteStudent(studentToDelete.id);
      if (res.success) {
        setStudents(prev => prev.filter(s => s.id !== studentToDelete.id));
        setStudentToDelete(null);
      } else {
        alert(res.message);
      }
    } catch (err) {
      alert('Deletion error: ' + err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-forest">Student Directory &amp; Accounts</h2>
          <p className="text-xs text-forest/60">
            View student records, activate/deactivate accounts, and manage registrations. Passwords are never displayed.
          </p>
        </div>
        <div className="px-3.5 py-1.5 rounded-xl bg-palesage border border-[#CBD5CE]/60 text-xs font-semibold text-forest font-mono">
          Total: {students.length} Student Record(s)
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-[#CBD5CE]/60 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        
        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-forest/40" />
          <input
            type="text"
            placeholder="Search student name, reg no, or user id..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
          />
        </div>

        {/* Branch Filter */}
        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
        >
          <option value="all">All Departments</option>
          <option value="cse">CSE Core</option>
          <option value="aiml">CSE (AI &amp; ML)</option>
        </select>

        {/* Year Filter */}
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
        >
          <option value="all">All Academic Years</option>
          <option value="1">1st Year</option>
          <option value="2">2nd Year</option>
          <option value="3">3rd Year</option>
          <option value="4">4th Year</option>
        </select>

        {/* Status Filter */}
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl border border-[#CBD5CE] bg-white focus:outline-none focus:ring-2 focus:ring-sage/40"
        >
          <option value="all">All Account Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive / Suspended</option>
        </select>

      </div>

      {/* Students Table */}
      <div className="bg-white rounded-3xl border border-[#CBD5CE]/60 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-forest/60">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-sage border-t-transparent mb-2"></div>
            <p className="text-xs">Loading student records...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="py-20 text-center text-forest/60 p-6 space-y-2">
            <Users className="w-10 h-10 text-forest/30 mx-auto" />
            <p className="font-bold text-sm">No students found matching your criteria</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-palesage/60 border-b border-[#CBD5CE]/40 text-forest/70 uppercase tracking-wider text-[11px] font-bold">
                <tr>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Registration No</th>
                  <th className="py-3 px-4">User ID</th>
                  <th className="py-3 px-4">Branch &amp; Year</th>
                  <th className="py-3 px-4">Logins</th>
                  <th className="py-3 px-4">Registered Date</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5CE]/20 text-forest">
                {students.map((student) => {
                  const isActive = student.account_status === 'active';
                  return (
                    <tr key={student.id} className="hover:bg-palesage/30 transition-colors">
                      <td className="py-3.5 px-4 font-semibold">{student.full_name}</td>
                      <td className="py-3.5 px-4 font-mono font-medium">{student.registration_number}</td>
                      <td className="py-3.5 px-4 font-mono text-sage font-bold">{student.user_id}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-[11px] uppercase">
                          {student.department} • Year {student.year}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono">{student.login_count || 0}</td>
                      <td className="py-3.5 px-4 text-forest/60">
                        {new Date(student.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize ${
                          isActive
                            ? 'bg-sage/15 text-sage'
                            : 'bg-terracotta/15 text-terracotta'
                        }`}>
                          {student.account_status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleToggleStatus(student)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                              isActive
                                ? 'border-[#CBD5CE] text-forest/70 hover:bg-terracotta/10 hover:text-terracotta'
                                : 'border-sage/40 bg-sage/10 text-sage hover:bg-sage hover:text-alabaster'
                            }`}
                            title={isActive ? 'Deactivate Account' : 'Activate Account'}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          
                          <button
                            onClick={() => setStudentToDelete(student)}
                            className="p-1.5 text-forest/40 hover:text-terracotta hover:bg-terracotta/10 rounded-lg transition-colors"
                            title="Delete Student"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal for Account Deletion */}
      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#CBD5CE]/60 max-w-sm w-full p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-terracotta/15 text-terracotta flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            
            <div className="text-center space-y-1">
              <h3 className="text-lg font-bold text-forest">Delete Student Account?</h3>
              <p className="text-xs text-forest/70">
                Are you sure you want to permanently delete <strong>{studentToDelete.full_name}</strong> ({studentToDelete.user_id})? This action cannot be undone.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setStudentToDelete(null)}
                className="py-2.5 px-4 rounded-xl border border-[#CBD5CE] text-xs font-semibold text-forest hover:bg-palesage"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="py-2.5 px-4 rounded-xl bg-terracotta hover:bg-terracotta-dark text-alabaster text-xs font-semibold shadow-xs"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
