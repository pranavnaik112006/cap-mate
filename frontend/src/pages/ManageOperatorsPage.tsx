import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { User } from '../types';
import { ConfirmationModal } from '../components/ConfirmationModal';
import {
  Users2,
  UserPlus,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Search,
  Activity,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const ManageOperatorsPage: React.FC = () => {
  const [operators, setOperators] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Create Operator Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newLoginId, setNewLoginId] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Reset Password Modal
  const [resetTargetUser, setResetTargetUser] = useState<User | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  // Activity Log Modal
  const [activeLogsUser, setActiveLogsUser] = useState<User | null>(null);
  const [userLogs, setUserLogs] = useState<any[]>([]);

  const fetchOperators = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<User[]>('/operators');
      setOperators(data);
    } catch (err) {
      console.error('Failed to load operators:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOperators();
  }, []);

  const handleCreateOperator = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setIsSubmitting(true);

    try {
      await api.post('/operators', {
        login_id: newLoginId.trim(),
        display_name: newDisplayName.trim(),
        initial_password: newPassword
      });
      setShowCreateModal(false);
      setNewLoginId('');
      setNewDisplayName('');
      setNewPassword('');
      fetchOperators();
    } catch (err: any) {
      setCreateError(err.message || 'Failed to create operator');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (user: User) => {
    const nextStatus = user.account_status === 'active' ? 'disabled' : 'active';
    try {
      await api.put(`/operators/${user.user_id}`, {
        account_status: nextStatus
      });
      fetchOperators();
    } catch (err: any) {
      alert(`Update status failed: ${err.message}`);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser || !resetPasswordVal) return;
    setIsSubmitting(true);
    try {
      await api.put(`/operators/${resetTargetUser.user_id}`, {
        new_password: resetPasswordVal
      });
      setResetTargetUser(null);
      setResetPasswordVal('');
      alert('Password reset successfully. The operator must change it upon next login.');
    } catch (err: any) {
      alert(`Reset failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const viewUserActivity = async (user: User) => {
    setActiveLogsUser(user);
    try {
      const logs = await api.get<any[]>(`/operators/${user.user_id}/activity`);
      setUserLogs(logs);
    } catch (err: any) {
      alert(`Failed to load activity: ${err.message}`);
    }
  };

  const filteredOperators = operators.filter(
    (o) =>
      o.display_name.toLowerCase().includes(search.toLowerCase()) ||
      o.login_id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Manage Operators</h2>
            <span className="px-2.5 py-0.5 text-xs font-bold text-blue-700 bg-blue-100 rounded-full">
              {operators.length} Active Accounts
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Administer counseling desk operator accounts, provision login IDs, reset access credentials, and audit activity.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shrink-0 shadow-xs cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Create New Operator</span>
        </button>
      </div>

      {/* Operator List Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="relative w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or login ID..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 outline-hidden"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/80 font-bold">
                <th className="py-3 px-4">Operator Name</th>
                <th className="py-3 px-3">Login ID</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Created Date</th>
                <th className="py-3 px-3">Last Login</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading operators...
                  </td>
                </tr>
              ) : filteredOperators.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No operator accounts found.
                  </td>
                </tr>
              ) : (
                filteredOperators.map((op) => (
                  <tr key={op.user_id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {op.display_name}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-blue-700">
                      {op.login_id}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-blue-100 text-blue-800">
                        {op.role}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          op.account_status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {op.account_status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-500 text-[11px]">
                      {op.created_at?.slice(0, 10)}
                    </td>
                    <td className="py-3 px-3 text-slate-500 text-[11px]">
                      {op.last_login_at ? op.last_login_at.slice(0, 16).replace('T', ' ') : 'Never'}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      <button
                        onClick={() => viewUserActivity(op)}
                        title="View Operator Activity"
                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        Activity
                      </button>

                      <button
                        onClick={() => setResetTargetUser(op)}
                        title="Reset Password"
                        className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                      >
                        Reset Key
                      </button>

                      <button
                        onClick={() => handleToggleStatus(op)}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg cursor-pointer ${
                          op.account_status === 'active'
                            ? 'text-rose-700 bg-rose-50 hover:bg-rose-100'
                            : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                        }`}
                      >
                        {op.account_status === 'active' ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Operator Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 mb-1">Create Operator Account</h3>
            <p className="text-xs text-slate-500 mb-4">
              Provision a unique login ID and initial temporary password for counseling operators.
            </p>

            {createError && (
              <div className="p-3 mb-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateOperator} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Operator Display Name *</label>
                <input
                  type="text"
                  required
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder="e.g. Desk Counselor 2"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Unique Login ID *</label>
                <input
                  type="text"
                  required
                  value={newLoginId}
                  onChange={(e) => setNewLoginId(e.target.value)}
                  placeholder="e.g. operator02 or phone number"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Initial Password *</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  The operator will be forced to change this password on their first login.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl"
                >
                  {isSubmitting ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTargetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Reset Password for {resetTargetUser.display_name}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Enter a new temporary password for login ID <code className="font-bold">{resetTargetUser.login_id}</code>.
            </p>

            <form onSubmit={handleResetPassword} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">New Password *</label>
                <input
                  type="password"
                  required
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl outline-hidden"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setResetTargetUser(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl"
                >
                  {isSubmitting ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Operator Activity Logs Modal */}
      {activeLogsUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[85vh] bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Activity Audit: {activeLogsUser.display_name}
                </h3>
                <p className="text-xs text-slate-500">Login ID: {activeLogsUser.login_id}</p>
              </div>
              <button
                onClick={() => setActiveLogsUser(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-2 text-xs">
              {userLogs.length === 0 ? (
                <p className="text-center text-slate-400 py-6">No activity recorded for this operator yet.</p>
              ) : (
                userLogs.map((log, i) => (
                  <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-blue-700 font-mono">{log.action}</span>
                      <span className="text-[10px] text-slate-400">
                        {log.timestamp?.slice(0, 19).replace('T', ' ')}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      {typeof log.details === 'object' ? JSON.stringify(log.details) : log.details || 'Action logged'}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setActiveLogsUser(null)}
                className="px-4 py-2 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
