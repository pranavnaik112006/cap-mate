import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { CollegeList } from '../types';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  Globe2,
  Search,
  Eye,
  FileX,
  Archive,
  FileDown,
  Layers,
  History,
  CheckCircle2,
  Calendar
} from 'lucide-react';

interface PublishedListsPageProps {
  onViewList: (listId: string) => void;
}

export const PublishedListsPage: React.FC<PublishedListsPageProps> = ({ onViewList }) => {
  const [publishedLists, setPublishedLists] = useState<CollegeList[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal action
  const [activeModalAction, setActiveModalAction] = useState<{
    type: 'unpublish' | 'archive';
    listId: string;
    studentName: string;
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const fetchPublishedLists = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<{ total: number; items: CollegeList[] }>(
        `/college-lists?publication_status=Published&limit=50&search=${encodeURIComponent(search)}`
      );
      setPublishedLists(res.items);
    } catch (err) {
      console.error('Failed to load published lists:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPublishedLists();
  }, [search]);

  const handleConfirmAction = async () => {
    if (!activeModalAction) return;
    setIsProcessing(true);
    const { type, listId } = activeModalAction;

    try {
      await api.post(`/college-lists/${listId}/publication`, {
        action: type,
        notes: `Status changed to ${type} from Published Lists page.`
      });
      setActiveModalAction(null);
      fetchPublishedLists();
    } catch (err: any) {
      alert(`Action error: ${err.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Published Lists</h2>
            <span className="px-2.5 py-0.5 text-xs font-bold text-emerald-800 bg-emerald-100 rounded-full">
              {publishedLists.length} Live
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Administer officially published candidate preference lists. Lists remain accessible only to authorized operators.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or list ID..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden"
          />
        </div>
      </div>

      {/* Published Lists Cards Grid */}
      {isLoading ? (
        <div className="py-20 text-center text-slate-400 text-xs">
          Loading published lists...
        </div>
      ) : publishedLists.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/80 shadow-xs text-slate-400 text-xs">
          No published lists found. Once a list is saved, an authorized operator can publish it.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {publishedLists.map((item) => {
            const st = item.student_details;
            return (
              <div
                key={item.list_id}
                className="flex flex-col justify-between p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:border-emerald-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="font-mono text-xs font-bold text-blue-700">
                      {item.list_id}
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 rounded-full">
                      Published
                    </span>
                  </div>

                  <div className="mt-3">
                    <h3 className="text-base font-bold text-slate-900">{st.student_name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm font-black text-blue-600">{st.percentile.toFixed(2)}%</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-xs text-slate-600 font-semibold">{st.category}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-xs text-slate-500">{st.gender}</span>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600 bg-slate-50/70 p-3 rounded-2xl">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Target Region:</span>
                      <span className="font-medium text-slate-800">{st.region}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Total Options:</span>
                      <span className="font-bold text-slate-800">{item.colleges.length} Colleges</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Published Date:</span>
                      <span className="font-medium text-slate-700">{item.updated_date?.slice(0, 10)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100">
                  <button
                    onClick={() => onViewList(item.list_id)}
                    className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Options</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        api.downloadFile(`/export/pdf/${item.list_id}`, `CAP_Mate_${item.list_id}.pdf`)
                      }
                      title="Download PDF"
                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      <FileDown className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() =>
                        setActiveModalAction({
                          type: 'unpublish',
                          listId: item.list_id,
                          studentName: st.student_name
                        })
                      }
                      title="Unpublish"
                      className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"
                    >
                      <FileX className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() =>
                        setActiveModalAction({
                          type: 'archive',
                          listId: item.list_id,
                          studentName: st.student_name
                        })
                      }
                      title="Archive"
                      className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal */}
      {activeModalAction && (
        <ConfirmationModal
          isOpen={true}
          onClose={() => setActiveModalAction(null)}
          onConfirm={handleConfirmAction}
          title={activeModalAction.type === 'unpublish' ? 'Unpublish College List' : 'Archive College List'}
          message={`Are you sure you want to ${activeModalAction.type} list ${activeModalAction.listId} for ${activeModalAction.studentName}?`}
          confirmText={activeModalAction.type.toUpperCase()}
          variant="warning"
          isLoading={isProcessing}
        />
      )}
    </div>
  );
};
