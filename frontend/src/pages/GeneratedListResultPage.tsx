import React, { useState } from 'react';
import { api } from '../api/client';
import { GenerateListResponse, CollegeRecord, CollegeList } from '../types';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { CompareModal } from '../components/CompareModal';
import {
  Sparkles,
  Bookmark,
  Share2,
  FileDown,
  Trash2,
  MoveUp,
  MoveDown,
  Scale,
  Plus,
  Search,
  ExternalLink,
  Award,
  Briefcase,
  IndianRupee,
  Layers,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

interface GeneratedListResultPageProps {
  initialData: GenerateListResponse;
  onBack: () => void;
  onViewSavedList: (listId: string) => void;
}

export const GeneratedListResultPage: React.FC<GeneratedListResultPageProps> = ({
  initialData,
  onBack,
  onViewSavedList,
}) => {
  const [colleges, setColleges] = useState<CollegeRecord[]>(initialData.colleges);
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('All');
  const [compatibilityFilter, setCompatibilityFilter] = useState('All');

  // Selected for comparison
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Detail Modal
  const [activeCollegeDetail, setActiveCollegeDetail] = useState<CollegeRecord | null>(null);

  // Add College Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualBranch, setManualBranch] = useState('Computer Engineering');
  const [manualRegion, setManualRegion] = useState('Pune');
  const [manualCutoff, setManualCutoff] = useState('');

  // Save / Publish Modals & State
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedList, setSavedList] = useState<CollegeList | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const student = initialData.student_details;

  // Filtered colleges for display
  const displayColleges = colleges.filter((c) => {
    if (search) {
      const s = search.toLowerCase();
      const match =
        c.college_name.toLowerCase().includes(s) ||
        c.college_code.toLowerCase().includes(s) ||
        c.branch.toLowerCase().includes(s) ||
        c.region.toLowerCase().includes(s);
      if (!match) return false;
    }
    if (regionFilter !== 'All' && c.region !== regionFilter) return false;
    if (compatibilityFilter !== 'All' && c.compatibility !== compatibilityFilter) return false;
    return true;
  });

  // Reordering helpers
  const moveCollege = (index: number, direction: 'up' | 'down') => {
    const newItems = [...colleges];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newItems.length) return;

    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;

    // Recalculate order_index
    newItems.forEach((item, idx) => {
      item.order_index = idx + 1;
    });

    setColleges(newItems);
  };

  const removeCollege = (index: number) => {
    const newItems = colleges.filter((_, idx) => idx !== index);
    newItems.forEach((item, idx) => {
      item.order_index = idx + 1;
    });
    setColleges(newItems);
  };

  const toggleCompare = (id: string) => {
    if (selectedForCompare.includes(id)) {
      setSelectedForCompare(selectedForCompare.filter((item) => item !== id));
    } else {
      if (selectedForCompare.length >= 3) {
        alert('You can compare up to 3 colleges at a time.');
        return;
      }
      setSelectedForCompare([...selectedForCompare, id]);
    }
  };

  const handleAddManualCollege = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode || !manualName) return;

    const cutoffVal = manualCutoff ? parseFloat(manualCutoff) : undefined;
    const newCollege: CollegeRecord = {
      id: `MANUAL_${manualCode}_${Date.now()}`,
      college_code: manualCode.trim(),
      college_name: manualName.trim(),
      university: 'Autonomous / Affiliated',
      branch: manualBranch,
      region: manualRegion,
      location: manualRegion,
      historical_cutoff: cutoffVal,
      nirf_rank: 'Unavailable',
      nirf_score: 25.0,
      placement_score: 50.0,
      cutoff_score: cutoffVal ? (student.percentile >= cutoffVal ? 90.0 : 60.0) : 50.0,
      overall_score: 75.0,
      compatibility: cutoffVal && student.percentile >= cutoffVal ? 'Above historical cutoff' : 'Near historical cutoff',
      order_index: colleges.length + 1
    };

    setColleges([...colleges, newCollege]);
    setShowAddModal(false);
    setManualCode('');
    setManualName('');
  };

  const executeSave = async (publishImmediate = false) => {
    if (isSaving) return; // Prevent double-clicks
    setIsSaving(true);

    try {
      const payload = {
        student_details: student,
        colleges: colleges,
        recommendation_weights: initialData.weights_used,
        publication_status: publishImmediate ? 'Published' : 'Draft',
        notes: notes || (publishImmediate ? 'Published upon generation.' : 'Saved draft list.')
      };

      const result = await api.post<CollegeList>('/college-lists/save', payload);
      setSavedList(result);
      setSaveSuccessMsg(`College List successfully saved with List ID: ${result.list_id}`);
      setShowSaveConfirm(false);
      setShowPublishConfirm(false);
    } catch (err: any) {
      alert(`Save error: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPDF = async () => {
    if (!savedList) {
      // Prompt user to save first
      alert('Please save the list before downloading branded PDF report.');
      setShowSaveConfirm(true);
      return;
    }
    await api.downloadFile(`/export/pdf/${savedList.list_id}`, `CAP_Mate_${savedList.list_id}.pdf`);
  };

  const handleExportExcel = async () => {
    if (!savedList) {
      alert('Please save the list before downloading Excel report.');
      setShowSaveConfirm(true);
      return;
    }
    await api.downloadFile(`/export/excel/${savedList.list_id}`, `CAP_Mate_${savedList.list_id}.xlsx`);
  };

  const handleExportCSV = async () => {
    if (!savedList) {
      alert('Please save the list before downloading CSV report.');
      setShowSaveConfirm(true);
      return;
    }
    await api.downloadFile(`/export/csv/${savedList.list_id}`, `CAP_Mate_${savedList.list_id}.csv`);
  };

  const comparedCollegesList = colleges.filter((c) => selectedForCompare.includes(c.id || c.college_code));

  return (
    <div className="space-y-6">
      {/* Student Details Summary Header */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              title="Return to input form"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900">{student.student_name}</h2>
                <span className="px-2.5 py-0.5 text-xs font-bold text-blue-700 bg-blue-100 rounded-full">
                  {student.percentile.toFixed(2)} %ile
                </span>
                {savedList && (
                  <span className="px-2.5 py-0.5 text-xs font-mono font-bold text-emerald-800 bg-emerald-100 rounded-full">
                    {savedList.list_id}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Generated {colleges.length} prioritized options based on historical CAP cutoffs & merit statistics
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {!savedList ? (
              <>
                <button
                  onClick={() => setShowSaveConfirm(true)}
                  disabled={isSaving}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <Bookmark className="w-4 h-4" />
                  <span>Save List</span>
                </button>
                <button
                  onClick={() => setShowPublishConfirm(true)}
                  disabled={isSaving}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Publish</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => onViewSavedList(savedList.list_id)}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>View in Saved Lists</span>
                </button>
                <button
                  onClick={handleExportPDF}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                  title="Download Official PDF"
                >
                  <FileDown className="w-4 h-4 text-rose-600" />
                  <span>PDF</span>
                </button>
                <button
                  onClick={handleExportExcel}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                  title="Download Excel Spreadsheet"
                >
                  <FileDown className="w-4 h-4 text-emerald-600" />
                  <span>Excel</span>
                </button>
                <button
                  onClick={handleExportCSV}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                  title="Download CSV"
                >
                  <FileDown className="w-4 h-4 text-slate-600" />
                  <span>CSV</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Student Criteria Badges Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 text-xs">
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Category</span>
            <span className="font-bold text-slate-800">{student.category}</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Gender Quota</span>
            <span className="font-bold text-slate-800">{student.gender}</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Region</span>
            <span className="font-bold text-slate-800">{student.region}</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">CAP Round</span>
            <span className="font-bold text-slate-800">{student.cap_round}</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Cutoff Year</span>
            <span className="font-bold text-slate-800">{student.admission_year}</span>
          </div>
          <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block">Target Branches</span>
            <span className="font-bold text-slate-800 truncate block" title={student.preferred_branches.join(', ')}>
              {student.preferred_branches.length} Selected
            </span>
          </div>
        </div>

        {saveSuccessMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{saveSuccessMsg}</span>
            </div>
            {savedList && (
              <button
                onClick={() => onViewSavedList(savedList.list_id)}
                className="font-bold underline ml-3"
              >
                Go to Details →
              </button>
            )}
          </div>
        )}
      </div>

      {/* List Manipulation & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative w-48 sm:w-60">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search college or code..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden"
            />
          </div>

          {/* Compatibility Filter */}
          <select
            value={compatibilityFilter}
            onChange={(e) => setCompatibilityFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 outline-hidden font-medium text-slate-700"
          >
            <option value="All">All Compatibility Tiers</option>
            <option value="Above historical cutoff">Above Cutoff</option>
            <option value="Near historical cutoff">Near Cutoff</option>
            <option value="Below historical cutoff">Below Cutoff</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {selectedForCompare.length > 0 && (
            <button
              onClick={() => setShowCompareModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Compare Selected ({selectedForCompare.length})</span>
            </button>
          )}

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            <span>Add College Manually</span>
          </button>
        </div>
      </div>

      {/* College Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/80 font-bold">
                <th className="py-3 px-3 w-10 text-center">Compare</th>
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
                <th className="py-3 px-3 text-right">Order / Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayColleges.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-12 text-center text-slate-400">
                    No colleges match your current filter criteria.
                  </td>
                </tr>
              ) : (
                displayColleges.map((col, idx) => {
                  const isChecked = selectedForCompare.includes(col.id || col.college_code);
                  return (
                    <tr
                      key={`${col.college_code}-${col.branch}-${idx}`}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isChecked ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      {/* Checkbox for Compare */}
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCompare(col.id || col.college_code)}
                          className="w-4 h-4 rounded-sm text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                      </td>

                      {/* Rank Index */}
                      <td className="py-2.5 px-3 text-center font-bold text-slate-500">
                        {col.order_index || idx + 1}
                      </td>

                      {/* Code */}
                      <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                        {col.college_code}
                      </td>

                      {/* Name */}
                      <td className="py-2.5 px-4 font-semibold text-slate-900 max-w-xs">
                        <button
                          onClick={() => setActiveCollegeDetail(col)}
                          className="text-left hover:text-blue-600 hover:underline cursor-pointer leading-tight"
                        >
                          {col.college_name}
                        </button>
                        <span className="block text-[10px] text-slate-400 font-normal mt-0.5">
                          {col.university}
                        </span>
                      </td>

                      {/* Branch */}
                      <td className="py-2.5 px-3 text-slate-700 font-medium">
                        {col.branch}
                      </td>

                      {/* Region */}
                      <td className="py-2.5 px-3 text-slate-600">
                        {col.region}
                      </td>

                      {/* Cutoff */}
                      <td className="py-2.5 px-3 text-right font-bold text-slate-800">
                        {col.historical_cutoff ? `${col.historical_cutoff.toFixed(2)}%` : 'N/A'}
                      </td>

                      {/* NIRF */}
                      <td className="py-2.5 px-3 text-center font-semibold text-slate-700">
                        {col.nirf_rank && col.nirf_rank !== 'Unavailable' ? (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[11px] font-bold border border-amber-200/60">
                            #{col.nirf_rank}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">-</span>
                        )}
                      </td>

                      {/* Avg Pkg */}
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">
                        {col.average_package ? `₹${col.average_package} L` : 'N/A'}
                      </td>

                      {/* Fees */}
                      <td className="py-2.5 px-3 text-right text-slate-700">
                        {col.annual_fees ? `₹${col.annual_fees.toLocaleString()}` : 'N/A'}
                      </td>

                      {/* Score */}
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 font-black text-xs border border-blue-200/60">
                          {col.overall_score.toFixed(1)}
                        </span>
                      </td>

                      {/* Compatibility Badge */}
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
                          {col.compatibility.replace(' historical cutoff', '')}
                        </span>
                      </td>

                      {/* Actions & Reordering */}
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Advisory Disclaimer Card */}
      <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-2xl text-[11px] text-slate-600 flex items-start gap-2.5">
        <Layers className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-blue-900">Advisory Note:</strong> Recommendation scores reflect weighted multi-criteria algorithms (Cutoff 50%, NIRF 20%, Placements 30%) and historical CAP trends. These do not constitute guarantees of admission. Actual seat allotment is determined exclusively by the State CET Cell merit ranks and candidate option forms.
        </p>
      </div>

      {/* Confirmation Modals */}
      <ConfirmationModal
        isOpen={showSaveConfirm}
        onClose={() => setShowSaveConfirm(false)}
        onConfirm={() => executeSave(false)}
        title="Save College List"
        message={`Are you sure you want to permanently save this list of ${colleges.length} colleges for ${student.student_name}? It will be stored in Firestore and can be retrieved or edited anytime.`}
        confirmText="Save to Database"
        variant="primary"
        isLoading={isSaving}
      />

      <ConfirmationModal
        isOpen={showPublishConfirm}
        onClose={() => setShowPublishConfirm(false)}
        onConfirm={() => executeSave(true)}
        title="Publish College List"
        message={`Publishing will save this list and mark it as officially Published for student ${student.student_name}. Are you ready to proceed?`}
        confirmText="Save & Publish"
        variant="primary"
        isLoading={isSaving}
      />

      {/* Compare Modal */}
      <CompareModal
        isOpen={showCompareModal}
        onClose={() => setShowCompareModal(false)}
        colleges={comparedCollegesList}
      />

      {/* College Detail Modal */}
      {activeCollegeDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-blue-100 text-blue-800 font-mono">
                  Code {activeCollegeDetail.college_code}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">{activeCollegeDetail.college_name}</h3>
                <p className="text-xs text-slate-500">{activeCollegeDetail.university} • {activeCollegeDetail.region}</p>
              </div>
              <button
                onClick={() => setActiveCollegeDetail(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Branch</span>
                <span className="font-bold text-slate-800">{activeCollegeDetail.branch}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Cutoff Compatibility</span>
                <span className="font-bold text-slate-800">{activeCollegeDetail.compatibility}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Historical Cutoff %</span>
                <span className="font-bold text-slate-800">{activeCollegeDetail.historical_cutoff ?? 'N/A'}%</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Overall Score</span>
                <span className="font-bold text-blue-700">{activeCollegeDetail.overall_score.toFixed(1)} / 100</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Average Package</span>
                <span className="font-bold text-emerald-700">₹{activeCollegeDetail.average_package ?? 'N/A'} LPA</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Annual Fees</span>
                <span className="font-bold text-slate-800">₹{activeCollegeDetail.annual_fees?.toLocaleString() ?? 'N/A'}</span>
              </div>
            </div>

            {activeCollegeDetail.official_website && (
              <a
                href={activeCollegeDetail.official_website}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors"
              >
                <span>Visit Official Website</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Manual Add College Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Add College Manually</h3>
            <form onSubmit={handleAddManualCollege} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">College Code *</label>
                <input
                  type="text"
                  required
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="e.g. 6271"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">College Name *</label>
                <input
                  type="text"
                  required
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="e.g. Pune Institute of Computer Technology"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Branch</label>
                <input
                  type="text"
                  value={manualBranch}
                  onChange={(e) => setManualBranch(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Region</label>
                <input
                  type="text"
                  value={manualRegion}
                  onChange={(e) => setManualRegion(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Historical Cutoff %</label>
                <input
                  type="number"
                  step="0.01"
                  value={manualCutoff}
                  onChange={(e) => setManualCutoff(e.target.value)}
                  placeholder="e.g. 98.50"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl"
                >
                  Add to List
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
