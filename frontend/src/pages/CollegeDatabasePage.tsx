import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { CollegeDatabaseItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  Building2,
  Search,
  Plus,
  Eye,
  Edit,
  Trash2,
  ExternalLink,
  Award,
  Briefcase,
  IndianRupee,
  Layers,
  MapPin,
  School
} from 'lucide-react';

export const CollegeDatabasePage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [colleges, setColleges] = useState<CollegeDatabaseItem[]>([]);
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('All');
  const [isLoading, setIsLoading] = useState(true);

  // College Detail Modal
  const [selectedCollege, setSelectedCollege] = useState<any | null>(null);

  // Add / Edit Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formUniv, setFormUniv] = useState('');
  const [formLoc, setFormLoc] = useState('');
  const [formRegion, setFormRegion] = useState('Pune');
  const [formBranches, setFormBranches] = useState('');
  const [formWebsite, setFormWebsite] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete state
  const [deleteCode, setDeleteCode] = useState<string | null>(null);

  const fetchColleges = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<CollegeDatabaseItem[]>(
        `/colleges?search=${encodeURIComponent(search)}&region=${encodeURIComponent(regionFilter)}`
      );
      setColleges(res);
    } catch (err) {
      console.error('Failed to load colleges:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchColleges();
  }, [search, regionFilter]);

  const handleOpenAdd = () => {
    setIsEditing(false);
    setFormCode('');
    setFormName('');
    setFormUniv('');
    setFormLoc('');
    setFormRegion('Pune');
    setFormBranches('Computer Engineering, Information Technology, Electronics and Telecommunication');
    setFormWebsite('');
    setShowEditModal(true);
  };

  const handleOpenEdit = (col: CollegeDatabaseItem) => {
    setIsEditing(true);
    setFormCode(col.college_code);
    setFormName(col.college_name);
    setFormUniv(col.university);
    setFormLoc(col.location);
    setFormRegion(col.cap_region);
    setFormBranches(col.branches.join(', '));
    setFormWebsite(col.official_website || '');
    setShowEditModal(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const branchList = formBranches.split(',').map((b) => b.trim()).filter(Boolean);

    try {
      if (isEditing) {
        await api.put(`/colleges/${formCode}`, {
          college_name: formName,
          university: formUniv,
          location: formLoc,
          cap_region: formRegion,
          branches: branchList,
          official_website: formWebsite
        });
      } else {
        await api.post('/colleges', {
          college_code: formCode,
          college_name: formName,
          university: formUniv,
          location: formLoc,
          cap_region: formRegion,
          branches: branchList,
          official_website: formWebsite,
          autonomous: true,
          status: 'Autonomous'
        });
      }
      setShowEditModal(false);
      fetchColleges();
    } catch (err: any) {
      alert(`Save college error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteCode) return;
    try {
      await api.delete(`/colleges/${deleteCode}`);
      setDeleteCode(null);
      fetchColleges();
    } catch (err: any) {
      alert(`Delete error: ${err.message}`);
    }
  };

  const viewCollegeDetails = async (code: string) => {
    try {
      const data = await api.get(`/colleges/${code}`);
      setSelectedCollege(data);
    } catch (err: any) {
      alert(`Failed to load details: ${err.message}`);
    }
  };

  const regions = [
    'All',
    'Pune',
    'Mumbai',
    'Nagpur',
    'Nashik',
    'Amravati',
    'Chhatrapati Sambhajinagar',
    'Kolhapur',
    'Other Maharashtra'
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">College Database</h2>
            <span className="px-2.5 py-0.5 text-xs font-bold text-blue-700 bg-blue-100 rounded-full">
              {colleges.length} Institutions
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified repository of Maharashtra CAP participating engineering institutes, NIRF ranks, packages, and cutoffs.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shrink-0 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New College</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by college name, code, or city..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden"
          />
        </div>

        <select
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 outline-hidden font-medium text-slate-700 sm:w-56"
        >
          {regions.map((r) => (
            <option key={r} value={r}>Region: {r}</option>
          ))}
        </select>
      </div>

      {/* Colleges Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/80 font-bold">
                <th className="py-3 px-3 w-16">Code</th>
                <th className="py-3 px-4">College Name</th>
                <th className="py-3 px-3">Region</th>
                <th className="py-3 px-3">University</th>
                <th className="py-3 px-3 text-center">NIRF</th>
                <th className="py-3 px-3 text-right">Avg Pkg</th>
                <th className="py-3 px-3 text-right">Placement %</th>
                <th className="py-3 px-3 text-right">Fees (INR)</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    Loading college database...
                  </td>
                </tr>
              ) : colleges.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No colleges match your filter query.
                  </td>
                </tr>
              ) : (
                colleges.map((col) => (
                  <tr key={col.college_code} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-blue-700">
                      {col.college_code}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 max-w-sm">
                      <button
                        onClick={() => viewCollegeDetails(col.college_code)}
                        className="hover:text-blue-600 hover:underline cursor-pointer text-left leading-tight"
                      >
                        {col.college_name}
                      </button>
                      <span className="block text-[10px] text-slate-400 font-normal mt-0.5">
                        {col.location}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{col.cap_region}</td>
                    <td className="py-3 px-3 text-slate-500 max-w-xs truncate" title={col.university}>
                      {col.university}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold">
                      {col.nirf_rank && col.nirf_rank !== 'Unavailable' ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[11px] font-bold border border-amber-200/60">
                          #{col.nirf_rank}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Unranked</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700">
                      {col.average_package ? `₹${col.average_package} L` : 'N/A'}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-800">
                      {col.placement_percentage ? `${col.placement_percentage}%` : 'N/A'}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-700">
                      {col.annual_fees ? `₹${col.annual_fees.toLocaleString()}` : 'N/A'}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => viewCollegeDetails(col.college_code)}
                          title="View College Details & Cutoffs"
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => handleOpenEdit(col)}
                              title="Edit College"
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteCode(col.college_code)}
                              title="Delete College"
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* College Full Details Modal */}
      {selectedCollege && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="font-mono text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md">
                  Code {selectedCollege.college.college_code}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  {selectedCollege.college.college_name}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedCollege.college.location} • {selectedCollege.college.cap_region} Region • {selectedCollege.college.university}
                </p>
              </div>
              <button
                onClick={() => setSelectedCollege(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-4 text-xs">
              {/* Branches */}
              <div>
                <span className="font-bold text-slate-700 block mb-1.5">Approved Engineering Branches:</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCollege.college.branches.map((b: string) => (
                    <span key={b} className="px-2.5 py-1 bg-slate-100 rounded-lg font-medium text-slate-700">
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Sample Cutoffs */}
              <div>
                <span className="font-bold text-slate-700 block mb-1.5">
                  Sample CAP Cutoff Percentiles ({selectedCollege.cutoffs?.length ?? 0} Records):
                </span>
                <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold sticky top-0">
                      <tr>
                        <th className="p-2">Branch</th>
                        <th className="p-2">Category</th>
                        <th className="p-2">Round</th>
                        <th className="p-2">Year</th>
                        <th className="p-2 text-right">Cutoff %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedCollege.cutoffs?.slice(0, 15).map((c: any) => (
                        <tr key={c.id}>
                          <td className="p-2 font-medium">{c.branch}</td>
                          <td className="p-2">{c.category} ({c.seat_type})</td>
                          <td className="p-2">{c.cap_round}</td>
                          <td className="p-2">{c.admission_year}</td>
                          <td className="p-2 text-right font-bold text-blue-700">{c.cutoff_percentile}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedCollege(null)}
                className="px-4 py-2 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              {isEditing ? `Edit College (Code: ${formCode})` : 'Add New College'}
            </h3>
            <form onSubmit={handleFormSubmit} className="space-y-3 text-xs">
              {!isEditing && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">College Code *</label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="e.g. 6006"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">College Full Name *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. COEP Technological University"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Affiliated University</label>
                <input
                  type="text"
                  value={formUniv}
                  onChange={(e) => setFormUniv(e.target.value)}
                  placeholder="e.g. Savitribai Phule Pune University"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Location / City</label>
                  <input
                    type="text"
                    value={formLoc}
                    onChange={(e) => setFormLoc(e.target.value)}
                    placeholder="e.g. Shivajinagar, Pune"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CAP Region</label>
                  <select
                    value={formRegion}
                    onChange={(e) => setFormRegion(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                  >
                    {regions.filter((r) => r !== 'All').map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Branches (comma separated)</label>
                <input
                  type="text"
                  value={formBranches}
                  onChange={(e) => setFormBranches(e.target.value)}
                  placeholder="Computer Engineering, IT, etc."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Official Website</label>
                <input
                  type="text"
                  value={formWebsite}
                  onChange={(e) => setFormWebsite(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl"
                >
                  {isSubmitting ? 'Saving...' : 'Save College'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmationModal
        isOpen={Boolean(deleteCode)}
        onClose={() => setDeleteCode(null)}
        onConfirm={handleDelete}
        title="Delete College"
        message={`Are you sure you want to permanently delete college ${deleteCode} from the database?`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
};
