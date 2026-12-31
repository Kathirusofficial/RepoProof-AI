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
      className={`border border-dashed border-surface-border rounded-lg p-10 flex flex-col items-center justify-center text-center bg-surface-card/40 ${
        className || ''
      }`}
    >
      <div className="w-11 h-11 rounded-lg bg-surface-elevated border border-surface-border flex items-center justify-center text-zinc-400 mb-4">
        {icon || <FolderGit2 className="w-5 h-5 text-zinc-400" />}
      </div>
      <h3 className="text-sm font-semibold text-zinc-100 mb-1">{title}</h3>
      <p className="text-xs text-zinc-400 max-w-md mb-5 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="primary" size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
