import React from 'react';
import { cn } from '@/lib/utils';
import woodTexture from '@/assets/wood-texture.jpg';

interface WoodenButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const WoodenButton = React.forwardRef<HTMLButtonElement, WoodenButtonProps>(
  ({ className, variant = 'primary', size = 'md', children, disabled, ...props }, ref) => {
    const sizeClasses = {
      sm: 'px-4 py-2 text-sm',
      md: 'px-6 py-3 text-base',
      lg: 'px-8 py-4 text-lg',
    };

    const variantClasses = {
      primary: 'bg-wood-medium text-primary-foreground hover:brightness-110',
      secondary: 'bg-wood-light text-card-foreground hover:brightness-105',
      accent: 'bg-sunset-orange text-accent-foreground hover:brightness-110',
    };

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={cn(
          'relative font-rye tracking-wide rounded-sm transition-all duration-150',
          'border-2 border-wood-dark',
          'shadow-wood hover:shadow-wood-lifted',
          'active:translate-y-[2px] active:shadow-none',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-wood',
          sizeClasses[size],
          variantClasses[variant],
          className
        )}
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(255,255,255,0.1), rgba(0,0,0,0.1)), url(${woodTexture})`,
          backgroundSize: 'cover',
          backgroundBlendMode: 'overlay',
        }}
        {...props}
      >
        {/* Nail decorations */}
        <span className="nail-head top-1 left-1" />
        <span className="nail-head top-1 right-1" />
        <span className="nail-head bottom-1 left-1" />
        <span className="nail-head bottom-1 right-1" />
        
        <span className="relative z-10 branded-text drop-shadow-sm">
          {children}
        </span>
      </button>
    );
  }
);

WoodenButton.displayName = 'WoodenButton';
