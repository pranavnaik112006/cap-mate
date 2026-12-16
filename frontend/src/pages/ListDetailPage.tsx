import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { CollegeList, CollegeRecord } from '../types';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  ArrowLeft,
  FileDown,
  Share2,
  Bookmark,
  Trash2,
  MoveUp,
  MoveDown,
  History,
  CheckCircle2,
  FileX,
  ExternalLink,
  Layers,
  Award,
  Briefcase,
  IndianRupee,
  Clock
} from 'lucide-react';

interface ListDetailPageProps {
  listId: string;
  onBack: () => void;
}

export const ListDetailPage: React.FC<ListDetailPageProps> = ({ listId, onBack }) => {
  const [list, setList] = useState<CollegeList | null>(null);
  const [colleges, setColleges] = useState<CollegeRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [notes, setNotes] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Status Action Modals
  const [confirmStatusAction, setConfirmStatusAction] = useState<'publish' | 'unpublish' | 'archive' | null>(null);

  const fetchListDetails = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<CollegeList>(`/college-lists/${listId}`);
      setList(data);
      setColleges(data.colleges);
      setHasUnsavedChanges(false);
    } catch (err: any) {
      alert(`Failed to load list details: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchListDetails();
  }, [listId]);

  const moveCollege = (index: number, direction: 'up' | 'down') => {
    const newItems = [...colleges];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newItems.length) return;

    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;

    newItems.forEach((item, idx) => {
      item.order_index = idx + 1;
    });

    setColleges(newItems);
    setHasUnsavedChanges(true);
  };

  const removeCollege = (index: number) => {
    const newItems = colleges.filter((_, idx) => idx !== index);
    newItems.forEach((item, idx) => {
      item.order_index = idx + 1;
    });
    setColleges(newItems);
    setHasUnsavedChanges(true);
  };

  const handleSaveEdits = async () => {
    if (!list) return;
    setIsSaving(true);
    try {
      const updated = await api.put<CollegeList>(`/college-lists/${list.list_id}`, {
        colleges: colleges,
        notes: notes || 'Updated list options and preference ordering.',
        increment_version: true
      });
      setList(updated);
      setColleges(updated.colleges);
      setHasUnsavedChanges(false);
      setSuccessMsg(`List updated to Version ${updated.version_number}`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(`Update failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (action: 'publish' | 'unpublish' | 'archive') => {
    if (!list) return;
    setIsSaving(true);
    try {
      const updated = await api.post<CollegeList>(`/college-lists/${list.list_id}/publication`, {
        action,
        notes: `Status changed to ${action} from detail view.`
      });
      setList(updated);
      setConfirmStatusAction(null);
      setSuccessMsg(`Status successfully updated to ${updated.publication_status}`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(`Status update failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPDF = () => api.downloadFile(`/export/pdf/${listId}`, `CAP_Mate_${listId}.pdf`);
  const handleExportExcel = () => api.downloadFile(`/export/excel/${listId}`, `CAP_Mate_${listId}.xlsx`);
  const handleExportCSV = () => api.downloadFile(`/export/csv/${listId}`, `CAP_Mate_${listId}.csv`);

  if (isLoading || !list) {
    return (
      <div className="py-20 text-center text-slate-400 text-sm">
        Loading college list details...
      </div>
    );
  }

  const st = list.student_details;

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900">{st.student_name}</h2>
                <span className="font-mono text-xs font-bold text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full">
                  {list.list_id}
                </span>
                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                  Version {list.version_number}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Created on {list.created_date?.slice(0, 10)} by {list.created_by_name || list.created_by}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {hasUnsavedChanges && (
              <button
                onClick={handleSaveEdits}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Bookmark className="w-4 h-4" />
                <span>Save New Version</span>
              </button>
            )}

            {list.publication_status === 'Published' ? (
              <button
                onClick={() => setConfirmStatusAction('unpublish')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors cursor-pointer"
              >
                <FileX className="w-4 h-4" />
                <span>Unpublish</span>
              </button>
            ) : (
              <button
                onClick={() => setConfirmStatusAction('publish')}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Publish</span>
              </button>
            )}

            <button
              onClick={handleExportPDF}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-rose-600" />
              <span>PDF</span>
            </button>

            <button
              onClick={handleExportExcel}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-emerald-600" />
              <span>Excel</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-slate-600" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Student metadata */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 text-xs">
          <div className="p-2.5 bg-slate-50 rounded-xl">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Percentile</span>
            <span className="font-bold text-slate-800">{st.percentile.toFixed(2)}%</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Category</span>
            <span className="font-bold text-slate-800">{st.category}</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Gender</span>
            <span className="font-bold text-slate-800">{st.gender}</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Region</span>
            <span className="font-bold text-slate-800">{st.region}</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">CAP Round</span>
            <span className="font-bold text-slate-800">{st.cap_round}</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Status</span>
            <span className="font-bold uppercase text-blue-700">{list.publication_status}</span>
          </div>
        </div>

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      {/* College Table with Reordering */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            Selected Option Preferences ({colleges.length} Colleges)
          </h3>
          {hasUnsavedChanges && (
            <span className="text-xs font-bold text-amber-600 animate-pulse">
              ● Unsaved ordering changes present
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/80 font-bold">
                <th className="py-3 px-3 w-12 text-center">#</th>
                <th className="py-3 px-3 w-16">Code</th>
                <th className="py-3 px-4">College Name</th>
                <th className="py-3 px-3">Branch</th>
                <th className="py-3 px-3">Region</th>
                <th className="py-3 px-3 text-right">Cutoff %</th>
                <th className="py-3 px-3 text-center">NIRF</th>
                <th className="py-3 px-3 text-right">Avg Pkg</th>
                <th className="py-3 px-3 text-right">Fees</th>
                <th className="py-3 px-3 text-center">Score</th>
                <th className="py-3 px-3 text-center">Compatibility</th>
                <th className="py-3 px-3 text-right">Order / Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {colleges.map((col, idx) => (
                <tr key={`${col.college_code}-${col.branch}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-3 text-center font-bold text-slate-500">
                    {col.order_index || idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                    {col.college_code}
                  </td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">
                    {col.college_name}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 font-medium">
                    {col.branch}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{col.region}</td>
                  <td className="py-2.5 px-3 text-right font-bold text-slate-800">
                    {col.historical_cutoff ? `${col.historical_cutoff}%` : 'N/A'}
                  </td>
                  <td className="py-2.5 px-3 text-center font-semibold text-slate-700">
                    {col.nirf_rank && col.nirf_rank !== 'Unavailable' ? `#${col.nirf_rank}` : '-'}
                  </td>
                  <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">
                    {col.average_package ? `₹${col.average_package} L` : 'N/A'}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-700">
                    {col.annual_fees ? `₹${col.annual_fees.toLocaleString()}` : 'N/A'}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-bold">
                      {col.overall_score?.toFixed(1) ?? 'N/A'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        col.compatibility === 'Above historical cutoff'
                          ? 'bg-emerald-100 text-emerald-800'
                          : col.compatibility === 'Near historical cutoff'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {col.compatibility?.replace(' historical cutoff', '')}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right space-x-1">
                    <button
                      onClick={() => moveCollege(idx, 'up')}
                      disabled={idx === 0}
                      title="Move Up"
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                    >
                      <MoveUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => moveCollege(idx, 'down')}
                      disabled={idx === colleges.length - 1}
                      title="Move Down"
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                    >
                      <MoveDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeCollege(idx)}
                      title="Remove College"
                      className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Publication and Audit History */}
      {list.publication_history && list.publication_history.length > 0 && (
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <History className="w-4 h-4 text-blue-600" />
            <span>Audit & Version History</span>
          </h4>
          <div className="space-y-2">
            {list.publication_history.map((h, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-blue-700 font-mono uppercase">{h.action}</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-slate-700">{h.notes || 'No comments'}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  By {h.by_user_name} on {h.timestamp?.slice(0, 19).replace('T', ' ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmStatusAction && (
        <ConfirmationModal
          isOpen={true}
          onClose={() => setConfirmStatusAction(null)}
          onConfirm={() => handleStatusChange(confirmStatusAction)}
          title={`Confirm ${confirmStatusAction.toUpperCase()}`}
          message={`Are you sure you want to mark list ${list.list_id} as ${confirmStatusAction.toUpperCase()}?`}
          confirmText={confirmStatusAction.toUpperCase()}
          variant="primary"
          isLoading={isSaving}
        />
      )}
    </div>
  );
};
