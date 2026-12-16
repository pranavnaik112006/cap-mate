import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { CollegeList } from '../types';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  Search,
  Filter,
  Eye,
  Copy,
  Share2,
  Trash2,
  FileDown,
  Archive,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Layers,
  Calendar,
  CheckCircle2,
  FileX
} from 'lucide-react';

interface SavedListsPageProps {
  onViewList: (listId: string) => void;
  onNavigateGenerate: () => void;
}

export const SavedListsPage: React.FC<SavedListsPageProps> = ({ onViewList, onNavigateGenerate }) => {
  const [lists, setLists] = useState<CollegeList[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [status, setStatus] = useState('All');
  const [year, setYear] = useState<string>('All');
  const [sortBy, setSortBy] = useState('date');

  // Confirmation Modals
  const [activeModalAction, setActiveModalAction] = useState<{
    type: 'delete' | 'publish' | 'unpublish' | 'archive';
    listId: string;
    studentName: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const fetchLists = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '10');
      if (search) params.append('search', search);
      if (category !== 'All') params.append('category', category);
      if (status !== 'All') params.append('publication_status', status);
      if (year !== 'All') params.append('admission_year', year);
      params.append('sort_by', sortBy);

      const res = await api.get<{ total: number; items: CollegeList[] }>(`/college-lists?${params.toString()}`);
      setLists(res.items);
      setTotal(res.total);
    } catch (err) {
      console.error('Failed to load saved lists:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLists();
  }, [page, search, category, status, year, sortBy]);

  const handleDuplicate = async (listId: string) => {
    try {
      const duplicated = await api.post<CollegeList>(`/college-lists/${listId}/duplicate`);
      alert(`List duplicated successfully with new ID: ${duplicated.list_id}`);
      fetchLists();
    } catch (err: any) {
      alert(`Duplicate failed: ${err.message}`);
    }
  };

  const handleConfirmModalAction = async () => {
    if (!activeModalAction) return;
    setIsProcessing(true);
    const { type, listId } = activeModalAction;

    try {
      if (type === 'delete') {
        await api.delete(`/college-lists/${listId}`);
      } else if (type === 'publish') {
        await api.post(`/college-lists/${listId}/publication`, { action: 'publish', notes: 'Published from Saved Lists' });
      } else if (type === 'unpublish') {
        await api.post(`/college-lists/${listId}/publication`, { action: 'unpublish', notes: 'Unpublished by operator' });
      } else if (type === 'archive') {
        await api.post(`/college-lists/${listId}/publication`, { action: 'archive', notes: 'Archived list' });
      }
      setActiveModalAction(null);
      fetchLists();
    } catch (err: any) {
      alert(`Action error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const totalPages = Math.ceil(total / 10) || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Saved College Lists</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Retrieve, review, duplicate, edit, export, and manage publication states of all saved admissions lists.
          </p>
        </div>
        <button
          onClick={onNavigateGenerate}
          className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shrink-0 shadow-xs cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Generate New List</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5">
          {/* Search */}
          <div className="relative md:col-span-2">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search student name or list ID..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden"
            />
          </div>

          {/* Category Filter */}
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 outline-hidden font-medium text-slate-700"
          >
            <option value="All">All Categories</option>
            {['OPEN', 'OBC', 'SC', 'ST', 'VJ/DT', 'NT-B', 'NT-C', 'NT-D', 'EWS'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          {/* Publication Status Filter */}
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 outline-hidden font-medium text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
            <option value="Unpublished">Unpublished</option>
            <option value="Archived">Archived</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 outline-hidden font-medium text-slate-700"
          >
            <option value="date">Sort by Date (Newest)</option>
            <option value="percentile">Sort by Percentile (High-Low)</option>
            <option value="name">Sort by Student Name</option>
          </select>
        </div>
      </div>

      {/* Lists Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/80 font-bold">
                <th className="py-3 px-3">List ID</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-3">Percentile</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Gender</th>
                <th className="py-3 px-3">Region</th>
                <th className="py-3 px-3 text-center">Colleges</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Created By</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    Loading saved records...
                  </td>
                </tr>
              ) : lists.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-400">
                    No saved college lists match your query.
                  </td>
                </tr>
              ) : (
                lists.map((item) => {
                  const st = item.student_details;
                  return (
                    <tr key={item.list_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-blue-700">
                        {item.list_id}
                        {item.version_number > 1 && (
                          <span className="ml-1 text-[10px] text-slate-400 font-normal">
                            v{item.version_number}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        <button
                          onClick={() => onViewList(item.list_id)}
                          className="hover:text-blue-600 hover:underline cursor-pointer text-left"
                        >
                          {st.student_name}
                        </button>
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-800">
                        {st.percentile.toFixed(2)}%
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                          {st.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{st.gender}</td>
                      <td className="py-3 px-3 text-slate-600">{st.region}</td>
                      <td className="py-3 px-3 text-center font-bold text-slate-700">
                        {item.colleges.length}
                      </td>
                      <td className="py-3 px-3 text-slate-500 text-[11px]">
                        {item.created_date ? item.created_date.slice(0, 10) : 'N/A'}
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-[11px]">
                        {item.created_by_name || item.created_by}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            item.publication_status === 'Published'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.publication_status === 'Archived'
                              ? 'bg-slate-100 text-slate-700'
                              : item.publication_status === 'Unpublished'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.publication_status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onViewList(item.list_id)}
                            title="View / Edit List"
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDuplicate(item.list_id)}
                            title="Duplicate List"
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          {item.publication_status === 'Published' ? (
                            <button
                              onClick={() =>
                                setActiveModalAction({
                                  type: 'unpublish',
                                  listId: item.list_id,
                                  studentName: st.student_name
                                })
                              }
                              title="Unpublish"
                              className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"
                            >
                              <FileX className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                setActiveModalAction({
                                  type: 'publish',
                                  listId: item.list_id,
                                  studentName: st.student_name
                                })
                              }
                              title="Publish"
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg cursor-pointer"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            onClick={() =>
                              setActiveModalAction({
                                type: 'delete',
                                listId: item.list_id,
                                studentName: st.student_name
                              })
                            }
                            title="Delete List"
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-slate-100 text-xs text-slate-500">
            <span>
              Showing {lists.length} of {total} saved lists
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-slate-700">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {activeModalAction && (
        <ConfirmationModal
          isOpen={true}
          onClose={() => setActiveModalAction(null)}
          onConfirm={handleConfirmModalAction}
          title={
            activeModalAction.type === 'delete'
              ? 'Delete Saved List'
              : activeModalAction.type === 'publish'
              ? 'Publish List'
              : activeModalAction.type === 'unpublish'
              ? 'Unpublish List'
              : 'Archive List'
          }
          message={
            activeModalAction.type === 'delete'
              ? `Are you sure you want to permanently delete list ${activeModalAction.listId} for ${activeModalAction.studentName}? This cannot be undone.`
              : activeModalAction.type === 'publish'
              ? `Confirm publication of list ${activeModalAction.listId} for ${activeModalAction.studentName}.`
              : `Withdraw and unpublish list ${activeModalAction.listId}?`
          }
          confirmText={activeModalAction.type.toUpperCase()}
          variant={activeModalAction.type === 'delete' ? 'danger' : 'primary'}
          isLoading={isProcessing}
        />
      )}
    </div>
  );
};
