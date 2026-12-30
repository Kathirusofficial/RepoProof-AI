import React from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: 'none' | 'emerald' | 'cyan';
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  glow = 'none',
  ...props
}) => {
  const glowStyles = {
    none: '',
    emerald: 'hover:border-proof-emerald/40 transition-colors duration-150',
    cyan: 'hover:border-proof-cyan/40 transition-colors duration-150',
  };

  return (
    <div
      className={cn(
        'bg-surface-card border border-surface-border rounded-lg p-5 transition-colors',
        glowStyles[glow],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
