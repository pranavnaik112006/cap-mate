import React, { useState } from 'react';
import { api } from '../api/client';
import { StudentDetails, GenerateListResponse } from '../types';
import {
  Sparkles,
  User,
  Percent,
  CheckSquare,
  Square,
  AlertCircle,
  HelpCircle,
  Briefcase,
  IndianRupee,
  Layers,
  ArrowRight
} from 'lucide-react';

interface GenerateListPageProps {
  onGenerated: (data: GenerateListResponse) => void;
}

export const GenerateListPage: React.FC<GenerateListPageProps> = ({ onGenerated }) => {
  const [studentName, setStudentName] = useState('');
  const [percentile, setPercentile] = useState<string>('');
  const [category, setCategory] = useState('OPEN');
  const [gender, setGender] = useState('Male');
  const [region, setRegion] = useState('All regions');
  const [selectedBranches, setSelectedBranches] = useState<string[]>(['Computer Engineering', 'Information Technology']);
  const [capRound, setCapRound] = useState('Round 1');
  const [admissionYear, setAdmissionYear] = useState<number>(2024);
  const [maxFees, setMaxFees] = useState<string>('');
  const [focusPreference, setFocusPreference] = useState<'Placement-focused' | 'Balanced' | 'Cutoff-focused'>('Balanced');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = [
    'OPEN',
    'OBC',
    'SC',
    'ST',
    'VJ/DT',
    'NT-B',
    'NT-C',
    'NT-D',
    'EWS',
    'Other'
  ];

  const regions = [
    'All regions',
    'Pune',
    'Mumbai',
    'Nagpur',
    'Nashik',
    'Amravati',
    'Chhatrapati Sambhajinagar',
    'Kolhapur',
    'Other Maharashtra'
  ];

  const branches = [
    'Computer Engineering',
    'Information Technology',
    'Artificial Intelligence and Data Science',
    'Artificial Intelligence and Machine Learning',
    'Electronics and Telecommunication',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electrical Engineering',
    'Chemical Engineering'
  ];

  const handleBranchToggle = (branch: string) => {
    if (selectedBranches.includes(branch)) {
      if (selectedBranches.length > 1) {
        setSelectedBranches(selectedBranches.filter((b) => b !== branch));
      }
    } else {
      setSelectedBranches([...selectedBranches, branch]);
    }
  };

  const handleSelectAllBranches = () => {
    if (selectedBranches.length === branches.length) {
      setSelectedBranches(['Computer Engineering']);
    } else {
      setSelectedBranches([...branches]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const pctNum = parseFloat(percentile);
    if (isNaN(pctNum) || pctNum < 0 || pctNum > 100) {
      setError('Please enter a valid MHT CET percentile between 0.00 and 100.00.');
      return;
    }

    if (!studentName.trim()) {
      setError('Student name is required.');
      return;
    }

    const payload: StudentDetails = {
      student_name: studentName.trim(),
      percentile: pctNum,
      category,
      gender,
      region,
      preferred_branches: selectedBranches,
      cap_round: capRound,
      admission_year: admissionYear,
      max_annual_fees: maxFees ? parseFloat(maxFees) : undefined,
      focus_preference: focusPreference
    };

    setIsLoading(true);
    try {
      const response = await api.post<GenerateListResponse>('/recommendation/generate', payload);
      onGenerated(response);
    } catch (err: any) {
      setError(err.message || 'Failed to generate college list. Please verify input data.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Title */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-700 rounded-2xl">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Generate College List</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter student credentials and preferences to generate a personalized, weighted college option list.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Student Primary Credentials */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" />
            <span>1. Student Details & Percentile</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Student Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Rahul S. Shinde"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                MHT CET Percentile (0 - 100) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.0001"
                  min="0"
                  max="100"
                  required
                  value={percentile}
                  onChange={(e) => setPercentile(e.target.value)}
                  placeholder="e.g. 98.7521"
                  className="w-full pl-3.5 pr-8 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden font-semibold"
                />
                <Percent className="w-4 h-4 absolute right-3 top-3 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Admission Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden font-medium"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Candidate Gender (Seat Quota) <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGender('Male')}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                    gender === 'Male'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Male (General Seat)
                </button>
                <button
                  type="button"
                  onClick={() => setGender('Female')}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                    gender === 'Female'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Female (Ladies Seat)
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Step 2: Location & CAP Round */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <span>2. Location, CAP Round & Admission Year</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Preferred Region
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden font-medium"
              >
                {regions.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                CAP Round
              </label>
              <select
                value={capRound}
                onChange={(e) => setCapRound(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden font-medium"
              >
                <option value="Round 1">Round 1 (Initial Allotment)</option>
                <option value="Round 2">Round 2</option>
                <option value="Round 3">Round 3 (Final CAP Round)</option>
                <option value="All rounds">All Rounds Aggregate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Benchmark Cutoff Year
              </label>
              <select
                value={admissionYear}
                onChange={(e) => setAdmissionYear(parseInt(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden font-medium"
              >
                <option value={2024}>2024 (Latest CAP Cutoffs)</option>
                <option value={2023}>2023 Historical Data</option>
              </select>
            </div>
          </div>
        </div>

        {/* Step 3: Preferred Engineering Branches (Multi-select) */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-blue-600" />
              <span>3. Preferred Engineering Branches</span>
            </h3>
            <button
              type="button"
              onClick={handleSelectAllBranches}
              className="text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              {selectedBranches.length === branches.length ? 'Deselect All' : 'Select All Branches'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {branches.map((b) => {
              const isSelected = selectedBranches.includes(b);
              return (
                <button
                  type="button"
                  key={b}
                  onClick={() => handleBranchToggle(b)}
                  className={`flex items-start gap-2.5 p-3 rounded-2xl text-left border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/80 border-blue-300 text-blue-900 font-semibold shadow-xs'
                      : 'bg-slate-50/50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="mt-0.5 shrink-0 text-blue-600">
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                  <span className="text-xs leading-snug">{b}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 4: Optional Counseling Preferences */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-blue-600" />
            <span>4. Optional Counseling Preferences</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Maximum Annual Fees (INR, Optional)
              </label>
              <input
                type="number"
                value={maxFees}
                onChange={(e) => setMaxFees(e.target.value)}
                placeholder="e.g. 150000 (leave blank for no limit)"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden"
              />
              <p className="text-[11px] text-slate-400 mt-1">Excludes colleges with annual fees exceeding this amount.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Recommendation Weighting Focus
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['Balanced', 'Placement-focused', 'Cutoff-focused'] as const).map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    onClick={() => setFocusPreference(mode)}
                    className={`py-2 px-2 text-[11px] font-bold rounded-xl border text-center transition-all cursor-pointer ${
                      focusPreference === mode
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {focusPreference === 'Balanced' && 'Standard weights: Cutoff 50%, NIRF 20%, Placements 30%.'}
                {focusPreference === 'Placement-focused' && 'Emphasizes top recruiters and highest average packages (50% placement weight).'}
                {focusPreference === 'Cutoff-focused' && 'Prioritizes maximum compatibility with historical percentile limits (70% cutoff weight).'}
              </p>
            </div>
          </div>
        </div>

        {/* Generate Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-3 py-4 px-6 text-sm md:text-base font-black uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-2xl shadow-lg shadow-blue-600/25 transition-all disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Calculating Weighted Recommendations...
              </span>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>GENERATE COLLEGE LIST</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
