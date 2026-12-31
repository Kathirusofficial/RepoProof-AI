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
    emerald: 'bg-proof-emerald/10 text-emerald-400 border-proof-emerald/20',
    cyan: 'bg-surface-elevated text-zinc-200 border-surface-border-light',
    indigo: 'bg-surface-elevated text-zinc-200 border-surface-border-light',
    amber: 'bg-proof-amber/10 text-amber-300 border-proof-amber/20',
    rose: 'bg-proof-rose/10 text-rose-300 border-proof-rose/20',
    neutral: 'bg-surface-elevated text-zinc-300 border-surface-border',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 gap-1 font-medium',
    md: 'text-xs px-2.5 py-1 gap-1.5 font-medium',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border font-sans leading-none whitespace-nowrap',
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
