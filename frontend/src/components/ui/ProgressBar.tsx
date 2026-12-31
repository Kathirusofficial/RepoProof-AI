import React from 'react';
import { cn } from '../../utils/cn';

interface ProgressBarProps {
  value: number; // 0 to 100
  color?: 'emerald' | 'cyan' | 'indigo' | 'amber' | 'rose';
  height?: 'sm' | 'md';
  className?: string;
  showLabel?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  color = 'emerald',
  height = 'sm',
  className,
  showLabel = false,
}) => {
  const clamped = Math.min(100, Math.max(0, value));

  const colors = {
    emerald: 'bg-proof-emerald',
    cyan: 'bg-zinc-200',
    indigo: 'bg-zinc-300',
    amber: 'bg-proof-amber',
    rose: 'bg-proof-rose',
  };

  const heights = {
    sm: 'h-1',
    md: 'h-2',
  };

  return (
    <div className={cn('w-full', className)}>
      {showLabel && (
        <div className="flex justify-between items-center text-xs mb-1.5 font-sans">
          <span className="text-zinc-400">Progress</span>
          <span className="text-zinc-200 font-medium tabular-nums">{clamped}%</span>
        </div>
      )}
      <div className={cn('w-full bg-surface-elevated rounded-full overflow-hidden border border-surface-border/50', heights[height])}>
        <div
          className={cn('h-full transition-all duration-300 rounded-full', colors[color])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
