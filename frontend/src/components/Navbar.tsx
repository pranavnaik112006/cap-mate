import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Menu, LogOut, KeyRound, Shield, UserCircle2 } from 'lucide-react';

interface NavbarProps {
  onToggleSidebar: () => void;
  onOpenPasswordModal: () => void;
  currentPageTitle?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleSidebar,
  onOpenPasswordModal,
  currentPageTitle = 'Dashboard'
}) => {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 bg-white border-b border-slate-200/80 shadow-xs">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 text-slate-600 rounded-lg lg:hidden hover:bg-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-600/20"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-slate-900 leading-tight">
            {currentPageTitle}
          </h1>
          <p className="text-xs text-slate-500 hidden sm:block">
            Maharashtra MHT CET Counseling Portal
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* User Card */}
        {user && (
          <div className="flex items-center gap-2.5 pl-3 pr-2 py-1.5 bg-slate-50 border border-slate-200/80 rounded-full">
            <div className="flex items-center justify-center w-7 h-7 rounded-full bg-blue-100 text-blue-700">
              {user.role === 'admin' ? (
                <Shield className="w-4 h-4" />
              ) : (
                <UserCircle2 className="w-4 h-4" />
              )}
            </div>
            <div className="text-left hidden md:block">
              <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                {user.display_name}
                <span className={`px-1.5 py-0.2 text-[10px] font-bold rounded-sm uppercase tracking-wider ${
                  user.role === 'admin' 
                    ? 'bg-amber-100 text-amber-800' 
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {user.role}
                </span>
              </div>
              <div className="text-[10px] text-slate-500">ID: {user.login_id}</div>
            </div>
          </div>
        )}

        {/* Change Password Button */}
        <button
          onClick={onOpenPasswordModal}
          title="Change Password"
          className="p-2 text-slate-600 rounded-lg hover:text-blue-700 hover:bg-blue-50 transition-colors"
        >
          <KeyRound className="w-4 h-4" />
        </button>

        {/* Logout Button */}
        <button
          onClick={logout}
          title="Sign Out"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors border border-rose-200/60"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};
