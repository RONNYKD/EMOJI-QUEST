import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { TemperatureLevel } from '@/lib/proximityCalculator';

interface PositionBadgeProps {
  lastGuessTemperature: TemperatureLevel | null;
  className?: string;
}

// Generate consistent rank based on temperature
const getRankFromTemperature = (temp: TemperatureLevel | null, seed: number = 0): number => {
  if (!temp) return 20;

  const rankRanges: Record<TemperatureLevel, [number, number]> = {
    correct: [1, 3],
    hot: [4, 8],
    warm: [9, 13],
    cold: [14, 17],
    freezing: [18, 20],
  };

  const [min, max] = rankRanges[temp];
  // Use seed for consistent randomness
  const range = max - min + 1;
  return min + (seed % range);
};

export const PositionBadge: React.FC<PositionBadgeProps> = ({
  lastGuessTemperature,
  className,
}) => {
  // Generate consistent rank using today's date as seed
  const rank = useMemo(() => {
    const seed = new Date().getDate();
    return getRankFromTemperature(lastGuessTemperature, seed);
  }, [lastGuessTemperature]);

  if (!lastGuessTemperature) {
    return (
      <div className={cn('flex flex-col items-center gap-2', className)}>
        <div className="text-primary-foreground/60 text-sm font-secular text-center">
          Make your first guess
        </div>
      </div>
    );
  }

  const totalPlayers = 20;

  // Color based on temperature
  const getRankColor = () => {
    if (lastGuessTemperature === 'correct') return 'text-sunset-golden';
    if (lastGuessTemperature === 'hot') return 'text-desert-rock';
    if (lastGuessTemperature === 'warm') return 'text-sunset-orange';
    if (lastGuessTemperature === 'cold') return 'text-sky-400';
    return 'text-sky-500';
  };

  const getStatusText = () => {
    if (lastGuessTemperature === 'correct') return 'Bullseye!';
    if (lastGuessTemperature === 'hot') return 'Close!';
    if (lastGuessTemperature === 'warm') return 'Getting warmer';
    if (lastGuessTemperature === 'cold') return 'Cold trail';
    return 'Way off';
  };

  return (
    <div className={cn('flex flex-col items-center gap-3', className)}>
      {/* Metal badge frame */}
      <div
        className="relative px-6 py-4 rounded-lg border-4 border-metal-iron bg-gradient-to-br from-wood-medium to-wood-dark shadow-wood-lifted"
        style={{
          boxShadow: '0 8px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
        }}
      >
        {/* Corner rivets */}
        <div className="absolute top-1 left-1 w-2 h-2 rounded-full bg-metal-iron shadow-nail" />
        <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-metal-iron shadow-nail" />
        <div className="absolute bottom-1 left-1 w-2 h-2 rounded-full bg-metal-iron shadow-nail" />
        <div className="absolute bottom-1 right-1 w-2 h-2 rounded-full bg-metal-iron shadow-nail" />

        {/* Metal plate overlay */}
        <div
          className="absolute inset-2 rounded-sm opacity-20 pointer-events-none"
          style={{
            background: 'repeating-linear-gradient(90deg, transparent 0px, rgba(255,255,255,0.05) 1px, transparent 2px, transparent 8px)',
          }}
        />

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center gap-1">
          <div className="font-rye text-xs text-primary-foreground/70 tracking-wider">
            YOUR RANK
          </div>
          <div className={cn('font-rye text-4xl font-bold tracking-tight', getRankColor())}>
            #{rank}
          </div>
          <div className="font-secular text-xs text-primary-foreground/60">
            out of {totalPlayers}
          </div>
        </div>
      </div>

      {/* Status text */}
      <div className={cn('font-rye text-sm tracking-wide', getRankColor())}>
        {getStatusText()}
      </div>
    </div>
  );
};
