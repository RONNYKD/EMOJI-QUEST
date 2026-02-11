import React from 'react';
import { cn } from '@/lib/utils';
import woodTexture from '@/assets/wood-texture.jpg';

interface WoodenCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'panel' | 'sign' | 'tile';
  children: React.ReactNode;
}

export const WoodenCard: React.FC<WoodenCardProps> = ({
  className,
  variant = 'panel',
  children,
  ...props
}) => {
  const variantClasses = {
    panel: 'p-6 rounded-sm',
    sign: 'p-4 rounded-sm border-4 border-wood-dark',
    tile: 'p-3 rounded-sm',
  };

  return (
    <div
      className={cn(
        'relative bg-card shadow-wood',
        variantClasses[variant],
        className
      )}
      style={{
        backgroundImage: `linear-gradient(to bottom, rgba(255,255,255,0.05), rgba(0,0,0,0.1)), url(${woodTexture})`,
        backgroundSize: 'cover',
        backgroundBlendMode: 'overlay',
      }}
      {...props}
    >
      {variant === 'sign' && (
        <>
          <span className="nail-head -top-1 left-4" />
          <span className="nail-head -top-1 right-4" />
        </>
      )}
      {children}
    </div>
  );
};
