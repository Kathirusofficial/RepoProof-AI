import React from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'emerald' | 'cyan' | 'indigo' | 'amber' | 'rose' | 'neutral';
  size?: 'sm' | 'md';
  className?: string;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'sm',
  className,
  icon,
}) => {
  const variants = {
    emerald: 'bg-proof-emerald/10 text-emerald-400 border-proof-emerald/30',
    cyan: 'bg-proof-cyan/10 text-cyan-400 border-proof-cyan/30',
    indigo: 'bg-proof-indigo/10 text-indigo-400 border-proof-indigo/30',
    amber: 'bg-proof-amber/10 text-amber-400 border-proof-amber/30',
    rose: 'bg-proof-rose/10 text-rose-400 border-proof-rose/30',
    neutral: 'bg-surface-elevated text-slate-300 border-surface-border',
  };

  const sizes = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-medium',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded border font-mono tracking-tight',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      {children}
    </span>
  );
};
