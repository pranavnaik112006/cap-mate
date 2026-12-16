import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  History,
  FileText
} from 'lucide-react';

export const UploadDatasetPage: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [datasetType, setDatasetType] = useState('cutoffs');
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [importResult, setImportResult] = useState<any | null>(null);
  const [uploadHistory, setUploadHistory] = useState<any[]>([]);

  const fetchHistory = async () => {
    try {
      const history = await api.get<any[]>('/dataset/history');
      setUploadHistory(history);
    } catch (err) {
      console.error('Failed to load upload history:', err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setPreviewData(null);
      setImportResult(null);
    }
  };

  const handlePreview = async () => {
    if (!file) return;
    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post<any>('/dataset/preview', formData);
      setPreviewData(res);
      setDatasetType(res.detected_type || 'cutoffs');

      // Auto-populate default mappings
      const initialMap: Record<string, string> = {};
      const cols = res.columns as string[];
      cols.forEach((col) => {
        const lower = col.toLowerCase();
        if (lower.includes('code')) initialMap['college_code'] = col;
        else if (lower.includes('name')) initialMap['college_name'] = col;
        else if (lower.includes('branch') || lower.includes('course')) initialMap['branch'] = col;
        else if (lower.includes('category') || lower.includes('caste')) initialMap['category'] = col;
        else if (lower.includes('cutoff') || lower.includes('percentile')) initialMap['cutoff_percentile'] = col;
        else if (lower.includes('year')) initialMap['admission_year'] = col;
        else if (lower.includes('round')) initialMap['cap_round'] = col;
        else if (lower.includes('gender') || lower.includes('sex')) initialMap['gender'] = col;
        else if (lower.includes('seat')) initialMap['seat_type'] = col;
        else if (lower.includes('pkg') || lower.includes('package')) initialMap['average_package'] = col;
        else if (lower.includes('rank') || lower.includes('nirf')) initialMap['nirf_rank'] = col;
        else if (lower.includes('fee')) initialMap['annual_fee'] = col;
      });
      setColumnMapping(initialMap);
    } catch (err: any) {
      alert(`Preview failed: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!file) return;
    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('dataset_type', datasetType);
    formData.append('column_mapping', JSON.stringify(columnMapping));

    try {
      const res = await api.post<any>('/dataset/confirm', formData);
      setImportResult(res);
      setPreviewData(null);
      setFile(null);
      fetchHistory();
    } catch (err: any) {
      alert(`Import failed: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const requiredFieldsByType: Record<string, string[]> = {
    colleges: ['college_code', 'college_name', 'cap_region', 'branches'],
    cutoffs: ['college_code', 'branch', 'category', 'cutoff_percentile'],
    placements: ['college_code', 'average_package', 'placement_percentage'],
    rankings: ['college_code', 'nirf_rank'],
    fees: ['college_code', 'annual_fee']
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-700 rounded-2xl">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Upload Dataset</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Import Maharashtra CAP cutoffs, placements, NIRF rankings, and college directories in CSV or Excel format.
            </p>
          </div>
        </div>
      </div>

      {/* File Upload Box */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-blue-600" />
          <span>Step 1: Choose Dataset File (.csv, .xlsx, .xls)</span>
        </h3>

        <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:border-blue-500 transition-colors">
          <input
            type="file"
            id="dataset-upload"
            accept=".csv, .xlsx, .xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <label htmlFor="dataset-upload" className="cursor-pointer flex flex-col items-center">
            <UploadCloud className="w-10 h-10 text-slate-400 mb-2" />
            <span className="text-sm font-bold text-slate-700">
              {file ? file.name : 'Click to select CSV or Excel file'}
            </span>
            <span className="text-xs text-slate-400 mt-1">
              Supports State CET Cell allotment sheets, NIRF ranking tables, and placement reports
            </span>
          </label>
        </div>

        {file && !previewData && (
          <div className="flex justify-end pt-2">
            <button
              onClick={handlePreview}
              disabled={isUploading}
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer"
            >
              {isUploading ? 'Parsing Dataset...' : 'Generate Preview & Column Mapping'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Preview and Column Mapping */}
      {previewData && (
        <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-5 animate-in fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Step 2: Map Columns and Confirm Import</h3>
              <p className="text-xs text-slate-500">
                Detected {previewData.total_rows} rows with {previewData.columns.length} columns in {previewData.filename}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-700">Dataset Type:</label>
              <select
                value={datasetType}
                onChange={(e) => setDatasetType(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-xl font-semibold"
              >
                <option value="cutoffs">CAP Cutoffs Data</option>
                <option value="colleges">Colleges Directory</option>
                <option value="placements">Placements Data</option>
                <option value="rankings">NIRF Rankings</option>
                <option value="fees">Fee Structures</option>
              </select>
            </div>
          </div>

          {/* Mapping Grid */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Field Mapping Configuration:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {(requiredFieldsByType[datasetType] || []).map((fieldKey) => (
                <div key={fieldKey} className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="block text-[11px] font-bold text-slate-700 mb-1 capitalize">
                    {fieldKey.replace('_', ' ')} *
                  </span>
                  <select
                    value={columnMapping[fieldKey] || ''}
                    onChange={(e) =>
                      setColumnMapping({ ...columnMapping, [fieldKey]: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-xl outline-hidden"
                  >
                    <option value="">-- Select File Column --</option>
                    {previewData.columns.map((c: string) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Sample Rows Preview */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 mb-2 uppercase tracking-wider">
              Sample Data Rows (First 5):
            </h4>
            <div className="overflow-x-auto border border-slate-200 rounded-2xl max-h-48">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 text-slate-500 font-semibold sticky top-0">
                  <tr>
                    {previewData.columns.map((c: string) => (
                      <th key={c} className="p-2 truncate">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewData.preview_rows.slice(0, 5).map((row: any, i: number) => (
                    <tr key={i}>
                      {previewData.columns.map((c: string) => (
                        <td key={c} className="p-2 text-slate-700 truncate max-w-xs">{String(row[c] ?? '')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div className="text-[11px] text-slate-500">
              Note: Older historical data is preserved. New records will update or append to the existing dataset.
            </div>
            <button
              onClick={handleConfirmImport}
              disabled={isUploading}
              className="flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer shadow-xs"
            >
              {isUploading ? 'Validating & Importing...' : 'Confirm & Import to Database'}
            </button>
          </div>
        </div>
      )}

      {/* Import Result Banner */}
      {importResult && (
        <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            <span>Dataset Import Completed Successfully</span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
              <span className="text-slate-500 block text-[10px]">Imported Records</span>
              <span className="text-base font-bold text-emerald-800">{importResult.imported_count}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-500 block text-[10px]">Duplicates Skipped</span>
              <span className="text-base font-bold text-slate-800">{importResult.duplicate_count}</span>
            </div>
            <div className="p-3 bg-rose-50 rounded-xl border border-rose-100">
              <span className="text-slate-500 block text-[10px]">Invalid / Rejected Rows</span>
              <span className="text-base font-bold text-rose-800">{importResult.invalid_count}</span>
            </div>
          </div>

          {importResult.invalid_rows?.length > 0 && (
            <div className="p-3 bg-rose-50/70 border border-rose-200 rounded-2xl text-xs space-y-1">
              <span className="font-bold text-rose-800">Validation Error Details:</span>
              <ul className="list-disc pl-4 text-rose-700 text-[11px] max-h-24 overflow-y-auto">
                {importResult.invalid_rows.map((inv: any, i: number) => (
                  <li key={i}>Row {inv.row}: {inv.reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Upload History Table */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
          <History className="w-4 h-4 text-blue-600" />
          <span>Upload Audit History</span>
        </h3>

        {uploadHistory.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">No dataset uploads recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-2.5">Date & Time</th>
                  <th className="p-2.5">Operator</th>
                  <th className="p-2.5">Dataset Type</th>
                  <th className="p-2.5">File Name</th>
                  <th className="p-2.5 text-right">Records Imported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {uploadHistory.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-2.5 text-slate-500 font-mono text-[11px]">
                      {item.timestamp?.slice(0, 19).replace('T', ' ')}
                    </td>
                    <td className="p-2.5 font-semibold text-slate-800">{item.user_name}</td>
                    <td className="p-2.5 capitalize">{item.details?.dataset_type || 'cutoffs'}</td>
                    <td className="p-2.5 text-slate-600">{item.details?.filename || 'Uploaded File'}</td>
                    <td className="p-2.5 text-right font-bold text-emerald-700">
                      +{item.details?.imported_records ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
