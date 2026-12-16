import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { Settings } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  Settings as SettingsIcon,
  Sliders,
  Scale,
  Percent,
  CheckCircle2,
  AlertTriangle,
  Save,
  RotateCcw
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [cutoffWeight, setCutoffWeight] = useState(50);
  const [nirfWeight, setNirfWeight] = useState(20);
  const [placementWeight, setPlacementWeight] = useState(30);
  const [nearRange, setNearRange] = useState(2.0);
  const [admissionYear, setAdmissionYear] = useState(2024);
  const [allowOpDelete, setAllowOpDelete] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<Settings>('/settings');
      setCutoffWeight(Math.round(data.cutoff_weight * 100));
      setNirfWeight(Math.round(data.nirf_weight * 100));
      setPlacementWeight(Math.round(data.placement_weight * 100));
      setNearRange(data.near_cutoff_range);
      setAdmissionYear(data.default_admission_year);
      setAllowOpDelete(data.allow_operator_list_delete);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const totalWeight = cutoffWeight + nirfWeight + placementWeight;
  const isWeightsValid = totalWeight === 100;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      alert('Only administrators can update global settings.');
      return;
    }

    if (!isWeightsValid) {
      setErrorMsg(`Total weights must sum to exactly 100%. Current total: ${totalWeight}%`);
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);

    try {
      await api.put('/settings', {
        cutoff_weight: cutoffWeight / 100.0,
        nirf_weight: nirfWeight / 100.0,
        placement_weight: placementWeight / 100.0,
        near_cutoff_range: nearRange,
        default_admission_year: admissionYear,
        allow_operator_list_delete: allowOpDelete
      });
      setSuccessMsg('Global recommendation engine settings saved successfully.');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setCutoffWeight(50);
    setNirfWeight(20);
    setPlacementWeight(30);
    setNearRange(2.0);
    setAdmissionYear(2024);
    setAllowOpDelete(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-700 rounded-2xl">
            <SettingsIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Portal Configuration & Settings</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize recommendation engine weighting parameters, cutoff range tolerances, and role permissions.
            </p>
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Recommendation Engine Weights */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-blue-600" />
                <span>Recommendation Scoring Weights</span>
              </h3>
              <p className="text-xs text-slate-500">
                Formula: Overall Score = (Cutoff × W<sub>cutoff</sub>) + (NIRF × W<sub>nirf</sub>) + (Placement × W<sub>placement</sub>)
              </p>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-black ${
              isWeightsValid ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}>
              Total: {totalWeight}%
            </div>
          </div>

          <div className="space-y-4">
            {/* Cutoff Weight */}
            <div>
              <div className="flex justify-between items-center mb-1 text-xs">
                <span className="font-semibold text-slate-700">Cutoff Compatibility Weight:</span>
                <span className="font-bold text-blue-700">{cutoffWeight}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="80"
                step="5"
                value={cutoffWeight}
                onChange={(e) => setCutoffWeight(parseInt(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">Controls how strongly historical cutoff match influences ranking.</p>
            </div>

            {/* NIRF Weight */}
            <div>
              <div className="flex justify-between items-center mb-1 text-xs">
                <span className="font-semibold text-slate-700">NIRF Ranking Weight:</span>
                <span className="font-bold text-blue-700">{nirfWeight}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                step="5"
                value={nirfWeight}
                onChange={(e) => setNirfWeight(parseInt(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">Normalizes institutional NIRF rank on a 0-100 score scale.</p>
            </div>

            {/* Placement Weight */}
            <div>
              <div className="flex justify-between items-center mb-1 text-xs">
                <span className="font-semibold text-slate-700">Placement Statistics Weight:</span>
                <span className="font-bold text-blue-700">{placementWeight}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="60"
                step="5"
                value={placementWeight}
                onChange={(e) => setPlacementWeight(parseInt(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">Evaluates verified average package LPA and placement percentages.</p>
            </div>
          </div>
        </div>

        {/* Near-Cutoff Range & Tolerances */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Scale className="w-4 h-4 text-blue-600" />
            <span>Near-Cutoff Range Classification</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Near Historical Cutoff Tolerance (± Percentile)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                max="10.0"
                value={nearRange}
                onChange={(e) => setNearRange(parseFloat(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Colleges within ±{nearRange}% of candidate percentile are labeled "Near historical cutoff".
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Admission Benchmark Year
              </label>
              <select
                value={admissionYear}
                onChange={(e) => setAdmissionYear(parseInt(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl outline-hidden font-medium"
              >
                <option value={2024}>2024 (Latest CAP Cutoffs)</option>
                <option value={2023}>2023 Historical Allotments</option>
              </select>
            </div>
          </div>
        </div>

        {/* Permissions */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            Operator Access Controls
          </h3>

          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-800 block">Allow Operators to Delete Saved Lists</span>
              <span className="text-[11px] text-slate-400">
                When disabled, only super administrators can permanently delete saved college lists.
              </span>
            </div>
            <input
              type="checkbox"
              checked={allowOpDelete}
              onChange={(e) => setAllowOpDelete(e.target.checked)}
              className="w-5 h-5 rounded-md text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Defaults</span>
          </button>

          <button
            type="submit"
            disabled={isSaving || !isWeightsValid || !isAdmin}
            className="flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Global Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
