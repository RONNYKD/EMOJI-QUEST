import React from 'react';
import { cn } from '@/lib/utils';

interface EmojiTileProps extends React.HTMLAttributes<HTMLDivElement> {
  emoji: string;
  size?: 'sm' | 'md' | 'lg';
}

export const EmojiTile: React.FC<EmojiTileProps> = ({
  emoji,
  size = 'md',
  className,
  onClick,
  ...props
}) => {
  const sizeClasses = {
    sm: 'w-12 h-12 text-2xl',
    md: 'w-16 h-16 text-4xl',
    lg: 'w-20 h-20 text-5xl',
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        'emoji-tile cursor-default transition-transform duration-200',
        onClick && 'cursor-pointer hover:scale-105 hover:-translate-y-1',
        sizeClasses[size],
        className
      )}
      {...props}
    >
      <span className="drop-shadow-sm">{emoji}</span>
    </div>
  );
};
