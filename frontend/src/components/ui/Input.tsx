import React, { forwardRef } from 'react';
import { cn } from '../../utils/cn';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-xs font-medium text-slate-300 mb-1.5 uppercase tracking-wider">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-3 text-slate-500 pointer-events-none flex items-center">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={cn(
              'w-full bg-surface-base border border-surface-border text-slate-100 rounded-md px-3.5 py-2 text-sm placeholder:text-slate-500 focus:outline-none focus:border-proof-emerald focus:ring-1 focus:ring-proof-emerald/50 transition-colors',
              icon && 'pl-9',
              error && 'border-proof-rose focus:border-proof-rose focus:ring-proof-rose/30',
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="mt-1 text-xs text-proof-rose">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
