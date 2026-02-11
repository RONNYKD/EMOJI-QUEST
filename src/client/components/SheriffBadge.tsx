import React from 'react';
import { cn } from '@/lib/utils';

interface SheriffBadgeProps {
  count: number;
  label?: string;
  className?: string;
}

export const SheriffBadge: React.FC<SheriffBadgeProps> = ({
  count,
  label,
  className,
}) => {
  return (
    <div className={cn('flex flex-col items-center gap-1', className)}>
      <div className="relative">
        {/* Star shape using CSS */}
        <div 
          className="w-12 h-12 flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, hsl(51 42% 55%) 0%, hsl(51 42% 40%) 50%, hsl(51 42% 55%) 100%)',
            clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
            boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
          }}
        >
          <span className="font-rye text-lg text-wood-dark drop-shadow-sm">{count}</span>
        </div>
      </div>
      {label && (
        <span className="text-xs font-secular text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
      )}
    </div>
  );
};
