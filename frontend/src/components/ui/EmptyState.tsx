import React from 'react';
import { Button } from './Button';
import { FolderGit2 } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}) => {
  return (
    <div
      className={`border border-dashed border-surface-border rounded-lg p-10 flex flex-col items-center justify-center text-center bg-surface-base/50 ${
        className || ''
      }`}
    >
      <div className="w-12 h-12 rounded-lg bg-surface-elevated border border-surface-border flex items-center justify-center text-slate-400 mb-4 shadow-sm">
        {icon || <FolderGit2 className="w-6 h-6 text-slate-400" />}
      </div>
      <h3 className="text-base font-semibold text-slate-200 mb-1">{title}</h3>
      <p className="text-sm text-slate-400 max-w-md mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="secondary" size="md">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
