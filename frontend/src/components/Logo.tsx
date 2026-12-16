import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showTagline = true, className = '' }) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-16 h-16'
  };

  const titleSizes = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-4xl'
  };

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* Brand Icon: Graduation Cap + Checkmark */}
      <div className={`relative flex items-center justify-center shrink-0 ${iconSizes[size]}`}>
        <svg viewBox="0 0 48 48" fill="none" className="w-full h-full drop-shadow-sm">
          {/* Mortarboard */}
          <polygon points="24,6 44,17 24,28 4,17" fill="#1E40AF" stroke="#1D4ED8" strokeWidth="2" strokeLinejoin="round"/>
          <path d="M12,22.5 v7 c0,6.5 5.5,10.5 12,10.5 s12,-4 12,-10.5 v-7" fill="#1E3A8A" opacity="0.95"/>
          {/* Tassel */}
          <path d="M40,19 v13" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round"/>
          <circle cx="40" cy="33" r="2.5" fill="#D97706"/>
          {/* Green Checkmark Badge */}
          <circle cx="34" cy="34" r="11" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5"/>
          <path d="M29 34 l3.5 3.5 l7 -7.5" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

      <div>
        <div className="flex items-center gap-1.5 leading-none">
          <span className={`font-black tracking-tight text-cap-blue-dark ${titleSizes[size]}`}>
            CAP
          </span>
          <span className={`font-black tracking-tight text-blue-600 ${titleSizes[size]}`}>
            Mate
          </span>
        </div>
        {showTagline && size !== 'sm' && (
          <p className="text-[11px] font-medium text-slate-500 tracking-wide mt-1">
            Your Smart Companion for CAP Admissions
          </p>
        )}
      </div>
    </div>
  );
};
