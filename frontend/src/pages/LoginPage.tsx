import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/Logo';
import { PasswordChangeModal } from '../components/PasswordChangeModal';
import { Lock, User as UserIcon, Eye, EyeOff, ShieldCheck, ArrowRight } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showChangeModal, setShowChangeModal] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await login(userId.trim(), password);
      if (res.must_change_password) {
        setShowChangeModal(true);
      }
    } catch (err: any) {
      // Clear error message without revealing specific credential
      setError(err.message || 'Invalid credentials. Please verify your User ID and password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50/40">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        {/* Brand Showcase */}
        <div className="flex justify-center mb-4">
          <Logo size="lg" showTagline={true} />
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-xl shadow-blue-900/5 rounded-3xl border border-slate-200/80">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900 text-center tracking-tight">
              Sign In to Operator Portal
            </h2>
            <p className="text-xs text-slate-500 text-center mt-1">
              Authorized access for CAP admission counseling & list management
            </p>
          </div>

          {error && (
            <div className="p-3 mb-5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl animate-shake">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                User ID / Login ID
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <UserIcon className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="e.g. 9322092791"
                  className="block w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50/50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 focus:bg-white transition-all outline-hidden text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="block w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50/50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 focus:bg-white transition-all outline-hidden text-slate-900 placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 shadow-md shadow-blue-600/20 transition-all disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Security Advisory footer */}
          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-400 justify-center">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Encrypted Session • Role-based Operator Authentication</span>
          </div>
        </div>

        {/* Demo Credentials hint */}
        <div className="mt-4 p-3 bg-white/70 backdrop-blur-xs rounded-2xl border border-slate-200/70 text-center text-[11px] text-slate-500">
          <span className="font-semibold text-slate-700">Initial Administrator: </span>
          <code className="px-1.5 py-0.5 bg-slate-100 rounded-md font-mono text-blue-700 font-bold">9322092791</code> /
          <span className="text-slate-600"> Password: </span>
          <code className="px-1.5 py-0.5 bg-slate-100 rounded-md font-mono text-slate-700 font-bold">11042006</code>
        </div>
      </div>

      {/* Mandatory First-Login Password Change Modal */}
      <PasswordChangeModal
        isOpen={showChangeModal}
        onClose={() => setShowChangeModal(false)}
        mandatory={true}
      />
    </div>
  );
};
