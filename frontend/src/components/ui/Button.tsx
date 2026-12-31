import React from 'react';
import { cn } from '../../utils/cn';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon,
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-obsidian-950 disabled:opacity-50 disabled:cursor-not-allowed select-none rounded-md';

  const variants = {
    primary:
      'bg-zinc-100 text-zinc-950 font-medium hover:bg-white focus:ring-zinc-300/50 active:scale-[0.99] shadow-subtle',
    secondary:
      'bg-surface-elevated text-zinc-200 hover:bg-surface-hover border border-surface-border focus:ring-zinc-500 active:scale-[0.99]',
    outline:
      'bg-transparent text-zinc-300 border border-surface-border hover:bg-surface-elevated hover:text-white hover:border-surface-border-light focus:ring-surface-border',
    danger:
      'bg-proof-rose/10 text-rose-300 border border-proof-rose/25 hover:bg-proof-rose/20 focus:ring-proof-rose/40',
    ghost:
      'bg-transparent text-zinc-400 hover:text-zinc-100 hover:bg-surface-hover focus:ring-zinc-700',
  };

  const sizes = {
    sm: 'text-xs px-2.5 py-1.5 gap-1.5',
    md: 'text-sm px-3.5 py-2 gap-2',
    lg: 'text-base px-5 py-2.5 gap-2.5',
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current shrink-0" />
      ) : (
        icon && <span className="inline-flex items-center shrink-0">{icon}</span>
      )}
      <span className="inline-flex items-center gap-1.5">{children}</span>
    </button>
  );
};
