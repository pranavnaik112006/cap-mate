import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { DashboardStats, ActivityItem } from '../types';
import {
  Sparkles,
  BookmarkCheck,
  Globe2,
  FileQuestion,
  Building2,
  Users2,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  ExternalLink,
  ArrowUpRight,
  TrendingUp,
  Clock
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface DashboardPageProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentLists, setRecentLists] = useState<ActivityItem[]>([]);
  const [totalLists, setTotalLists] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const [statsData, activityData] = await Promise.all([
        api.get<DashboardStats>('/dashboard/stats'),
        api.get<{ total: number; items: ActivityItem[] }>(`/dashboard/recent-activity?page=${page}&limit=7&search=${encodeURIComponent(search)}`),
      ]);
      setStats(statsData);
      setRecentLists(activityData.items);
      setTotalLists(activityData.total);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [page, search]);

  const statCards = [
    {
      title: 'Total Generated Lists',
      value: stats?.total_generated_lists ?? 0,
      icon: Sparkles,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-100',
    },
    {
      title: 'Saved College Lists',
      value: stats?.total_saved_lists ?? 0,
      icon: BookmarkCheck,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
      border: 'border-indigo-100',
    },
    {
      title: 'Published Lists',
      value: stats?.published_lists ?? 0,
      icon: Globe2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-100',
    },
    {
      title: 'Unpublished / Drafts',
      value: stats?.unpublished_lists ?? 0,
      icon: FileQuestion,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-100',
    },
    {
      title: 'Total Colleges',
      value: stats?.total_colleges ?? 0,
      icon: Building2,
      color: 'text-cyan-600',
      bg: 'bg-cyan-50',
      border: 'border-cyan-100',
    },
    {
      title: 'Authorized Operators',
      value: stats?.total_operators ?? 0,
      icon: Users2,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      border: 'border-purple-100',
    },
  ];

  // Recharts Data
  const chartData = [
    { name: 'Published', value: stats?.published_lists ?? 0, color: '#10B981' },
    { name: 'Draft / Unpublished', value: stats?.unpublished_lists ?? 0, color: '#F59E0B' },
  ];

  const totalPages = Math.ceil(totalLists / 7) || 1;

  return (
    <div className="space-y-6">
      {/* Hero Action Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between p-6 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 rounded-3xl text-white shadow-lg shadow-blue-900/10">
        <div>
          <span className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider bg-white/20 rounded-full text-blue-100">
            MHT CET Counseling Engine
          </span>
          <h2 className="text-2xl font-black tracking-tight mt-2">
            Welcome to CAP Mate
          </h2>
          <p className="text-xs md:text-sm text-blue-100 mt-1 max-w-xl leading-relaxed">
            Generate personalized Maharashtra engineering college lists based on historical cutoffs, category quotas, NIRF rankings, and placement statistics.
          </p>
        </div>
        <button
          onClick={() => onNavigate('generate')}
          className="mt-4 md:mt-0 flex items-center gap-2 px-5 py-3 text-xs md:text-sm font-bold bg-white text-blue-800 hover:bg-blue-50 active:bg-blue-100 rounded-2xl shadow-md transition-all shrink-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-blue-600" />
          <span>Generate New College List</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className={`p-4 bg-white rounded-2xl border ${card.border} shadow-xs flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-500 leading-tight">
                  {card.title}
                </span>
                <div className={`p-1.5 rounded-lg ${card.bg} ${card.color}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {isLoading ? '-' : card.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Analytics Visuals & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Publication Distribution Donut Chart */}
        <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span>List Publication Status</span>
            </h3>
            <span className="text-[11px] text-slate-400">Real-time metrics</span>
          </div>
          <div className="h-44 w-full flex items-center justify-center my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-6 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-slate-600">Published ({stats?.published_lists ?? 0})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span className="text-slate-600">Draft/Unpub ({stats?.unpublished_lists ?? 0})</span>
            </div>
          </div>
        </div>

        {/* Quick Portal Navigation Card */}
        <div className="lg:col-span-2 p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Admission Counseling Shortcuts</span>
            </h3>
            <span className="text-[11px] text-slate-400">Operator Tools</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-3">
            <button
              onClick={() => onNavigate('generate')}
              className="p-3.5 text-left rounded-2xl bg-blue-50/70 hover:bg-blue-100/70 border border-blue-100 transition-all cursor-pointer group"
            >
              <div className="p-2 bg-blue-600 text-white rounded-xl w-fit group-hover:scale-105 transition-transform">
                <Sparkles className="w-4 h-4" />
              </div>
              <h4 className="text-xs font-bold text-slate-900 mt-2.5">Generate College List</h4>
              <p className="text-[11px] text-slate-500 mt-1">Input percentile and generate 1-click recommendations</p>
            </button>

            <button
              onClick={() => onNavigate('saved-lists')}
              className="p-3.5 text-left rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-all cursor-pointer group"
            >
              <div className="p-2 bg-indigo-600 text-white rounded-xl w-fit group-hover:scale-105 transition-transform">
                <BookmarkCheck className="w-4 h-4" />
              </div>
              <h4 className="text-xs font-bold text-slate-900 mt-2.5">Saved Student Lists</h4>
              <p className="text-[11px] text-slate-500 mt-1">Search, modify versions, export to PDF or Excel</p>
            </button>

            <button
              onClick={() => onNavigate('database')}
              className="p-3.5 text-left rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-all cursor-pointer group"
            >
              <div className="p-2 bg-cyan-600 text-white rounded-xl w-fit group-hover:scale-105 transition-transform">
                <Building2 className="w-4 h-4" />
              </div>
              <h4 className="text-xs font-bold text-slate-900 mt-2.5">College Database</h4>
              <p className="text-[11px] text-slate-500 mt-1">Explore all Maharashtra institutes and cutoffs</p>
            </button>
          </div>

          <div className="p-2.5 bg-slate-50 rounded-xl text-[11px] text-slate-500 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>All generated college lists are permanently stored in database until deleted by authorized admin.</span>
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent Generated Lists</h3>
            <p className="text-xs text-slate-500">Student counseling records managed through the portal</p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search student or list ID..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 outline-hidden"
            />
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/70 font-semibold">
                <th className="py-2.5 px-3">List ID</th>
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3">Percentile</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Created By</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : recentLists.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No recent college lists found.
                  </td>
                </tr>
              ) : (
                recentLists.map((item) => (
                  <tr key={item.list_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                      {item.list_id}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                      {item.student_name}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      {item.percentile.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                      {item.created_date ? item.created_date.slice(0, 10) : 'N/A'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {item.created_by}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          item.publication_status === 'Published'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.publication_status === 'Archived'
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.publication_status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => onNavigate('list-detail', item.list_id)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
            <span>
              Showing {recentLists.length} of {totalLists} records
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
    </div>
  );
};
