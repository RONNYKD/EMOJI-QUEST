import React from 'react';
import { cn } from '@/lib/utils';
import { TemperatureLevel } from '@/lib/proximityCalculator';
import woodTexture from '@/assets/wood-texture.jpg';

interface GuessHistoryPlankProps {
  guess: string;
  temperature: TemperatureLevel;
  attemptNumber: number;
  isLatest?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const TEMPERATURE_STYLES: Record<TemperatureLevel, { icon: string; borderColor: string; bgTint: string }> = {
  freezing: {
    icon: '❄️',
    borderColor: 'border-l-sky-400',
    bgTint: 'bg-gradient-to-r from-sky-400/10 to-transparent',
  },
  cold: {
    icon: '🌬️',
    borderColor: 'border-l-sky-300',
    bgTint: 'bg-gradient-to-r from-sky-300/10 to-transparent',
  },
  warm: {
    icon: '☀️',
    borderColor: 'border-l-sunset-orange',
    bgTint: 'bg-gradient-to-r from-sunset-orange/15 to-transparent',
  },
  hot: {
    icon: '🔥',
    borderColor: 'border-l-desert-rock',
    bgTint: 'bg-gradient-to-r from-desert-rock/20 to-transparent',
  },
  correct: {
    icon: '⭐',
    borderColor: 'border-l-sunset-golden',
    bgTint: 'bg-gradient-to-r from-sunset-golden/20 to-transparent',
  },
};

export const GuessHistoryPlank: React.FC<GuessHistoryPlankProps> = ({
  guess,
  temperature,
  attemptNumber,
  isLatest = false,
  className,
  style,
}) => {
  const styles = TEMPERATURE_STYLES[temperature];

  return (
    <div 
      className={cn(
        'relative flex items-center gap-3 px-3 py-2 rounded-sm border-l-4 transition-all duration-300',
        styles.borderColor,
        isLatest ? 'shadow-wood scale-[1.02]' : 'shadow-sm opacity-90',
        className
      )}
      style={{
        backgroundImage: `url(${woodTexture})`,
        backgroundSize: 'cover',
        ...style,
      }}
    >
      {/* Temperature tint overlay */}
      <div className={cn('absolute inset-0 rounded-sm', styles.bgTint)} />

      {/* Nail head decoration */}
      <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-metal-iron shadow-nail" />

      {/* Content */}
      <div className="relative flex items-center gap-3 w-full">
        {/* Attempt number */}
        <span className="font-rye text-xs text-muted-foreground w-5">
          #{attemptNumber}
        </span>

        {/* Temperature icon */}
        <span className="text-sm">{styles.icon}</span>

        {/* Guess text */}
        <span 
          className={cn(
            'flex-1 font-secular text-sm truncate',
            temperature === 'correct' 
              ? 'text-sunset-golden font-bold' 
              : 'text-foreground/80 line-through decoration-1'
          )}
        >
          {guess}
        </span>
      </div>

      {/* Weathered edge effect for older guesses */}
      {!isLatest && (
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-wood-dark/10 rounded-sm pointer-events-none" />
      )}
    </div>
  );
};
