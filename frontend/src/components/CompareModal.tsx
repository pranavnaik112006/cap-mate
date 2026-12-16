import React from 'react';
import { CollegeRecord } from '../types';
import { X, Award, Briefcase, IndianRupee, Layers, ExternalLink } from 'lucide-react';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  colleges: CollegeRecord[];
}

export const CompareModal: React.FC<CompareModalProps> = ({ isOpen, onClose, colleges }) => {
  if (!isOpen || colleges.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-100 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-900">Side-by-Side College Comparison</h3>
            <p className="text-xs text-slate-500">
              Evaluating {colleges.length} selected institutions across admission cutoffs, NIRF rankings, and placement metrics.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Table */}
        <div className="flex-1 p-6 overflow-x-auto overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {colleges.map((col, idx) => (
              <div
                key={`${col.college_code}-${col.branch}-${idx}`}
                className="flex flex-col p-4 bg-slate-50 border border-slate-200/80 rounded-2xl shadow-xs"
              >
                {/* College Title */}
                <div className="pb-3 mb-3 border-b border-slate-200">
                  <div className="flex items-center justify-between mb-1">
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-blue-100 text-blue-800">
                      Code {col.college_code}
                    </span>
                    <span className="text-xs font-bold text-slate-500">#{col.order_index}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 leading-snug">{col.college_name}</h4>
                  <p className="text-xs text-slate-600 font-medium mt-1">{col.branch}</p>
                  <p className="text-[11px] text-slate-500">{col.region} • {col.university}</p>
                </div>

                {/* Score Pill */}
                <div className="flex items-center justify-between p-2.5 mb-3 bg-white rounded-xl border border-slate-200/70">
                  <span className="text-xs font-semibold text-slate-600">Overall Score</span>
                  <span className="text-base font-black text-blue-600">{col.overall_score.toFixed(1)} / 100</span>
                </div>

                {/* Comparison Grid */}
                <div className="space-y-2.5 text-xs flex-1">
                  <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-600" /> Cutoff Compatibility
                    </span>
                    <span className={`font-bold text-[11px] px-2 py-0.5 rounded-full ${
                      col.compatibility === 'Above historical cutoff'
                        ? 'bg-emerald-100 text-emerald-800'
                        : col.compatibility === 'Near historical cutoff'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {col.compatibility}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Historical Cutoff</span>
                    <span className="font-bold text-slate-900">
                      {col.historical_cutoff ? `${col.historical_cutoff}%` : 'N/A'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-amber-500" /> NIRF Ranking
                    </span>
                    <span className="font-bold text-slate-900">
                      {col.nirf_rank && col.nirf_rank !== 'Unavailable' ? `#${col.nirf_rank}` : 'Unranked'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-emerald-600" /> Average Package
                    </span>
                    <span className="font-bold text-slate-900">
                      {col.average_package ? `₹${col.average_package} LPA` : 'N/A'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Placement %</span>
                    <span className="font-bold text-slate-900">
                      {col.placement_percentage ? `${col.placement_percentage}%` : 'N/A'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <IndianRupee className="w-3.5 h-3.5 text-slate-400" /> Annual Fees
                    </span>
                    <span className="font-bold text-slate-900">
                      {col.annual_fees ? `₹${col.annual_fees.toLocaleString()}` : 'N/A'}
                    </span>
                  </div>
                </div>

                {col.official_website && (
                  <a
                    href={col.official_website}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold text-blue-600 hover:text-blue-800 bg-white hover:bg-blue-50 border border-slate-200 rounded-xl transition-colors"
                  >
                    <span>Visit Official Website</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100"
          >
            Close Comparison
          </button>
        </div>
      </div>
    </div>
  );
};
