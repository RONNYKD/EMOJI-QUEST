import React from 'react';
import { WoodenCard } from './WoodenCard';
import { RankingResult, getTemperatureIcon, getTemperatureColor } from '@/lib/rankingSystem';
import { TemperatureLevel } from '@/lib/proximityCalculator';
import { cn } from '@/lib/utils';

interface RankDisplayProps {
  ranking: RankingResult;
  playerGuess: string;
  playerTemp: TemperatureLevel;
  className?: string;
}

export const RankDisplay: React.FC<RankDisplayProps> = ({
  ranking,
  playerGuess,
  playerTemp,
  className,
}) => {
  const { rank, totalPlayers, percentile, playersAhead, playersBehind } = ranking;

  return (
    <WoodenCard variant="sign" className={cn('animate-fade-in', className)}>
      {/* Header */}
      <div className="text-center mb-4">
        <span className="font-rye text-lg text-sunset-golden">
          🤠 YOUR STANDING 🤠
        </span>
      </div>

      {/* Main Rank Display */}
      <div className="bg-wood-dark/30 rounded-sm p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="font-rye text-2xl text-foreground">
            #{rank.toLocaleString()}
          </span>
          <span className="text-sm text-muted-foreground">
            of {totalPlayers.toLocaleString()}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-wood-dark/50 rounded-full overflow-hidden mb-2">
          <div 
            className="h-full bg-gradient-to-r from-sunset-orange to-sunset-golden transition-all duration-1000"
            style={{ width: `${percentile}%` }}
          />
        </div>

        <div className="text-center">
          <span className="font-rye text-lg text-desert-sage">
            TOP {percentile.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Closest Guess Info */}
      <div className="bg-wood-light/20 rounded-sm p-3 mb-4">
        <span className="text-xs text-muted-foreground block mb-1">
          Closest Guess
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xl">{getTemperatureIcon(playerTemp)}</span>
          <span className={cn('font-rye text-base uppercase', getTemperatureColor(playerTemp))}>
            {playerTemp}
          </span>
        </div>
        <span className="text-sm text-foreground italic">
          "{playerGuess}"
        </span>
      </div>

      {/* Nearby Players */}
      {(playersAhead.length > 0 || playersBehind.length > 0) && (
        <div className="border-t border-wood-dark/30 pt-3">
          <span className="text-xs text-muted-foreground block mb-2">
            Nearby Gunslingers
          </span>
          
          {/* Players ahead */}
          {playersAhead.map((player, i) => (
            <div 
              key={`ahead-${i}`}
              className="flex items-center justify-between py-1 text-sm opacity-70"
            >
              <span className="text-muted-foreground">
                #{rank - (playersAhead.length - i)} {player.name}
              </span>
              <span className="text-xs">
                {player.solved ? `${player.guessCount} guess${player.guessCount > 1 ? 'es' : ''}` : getTemperatureIcon(player.highestTemp)}
              </span>
            </div>
          ))}
          
          {/* Current player marker */}
          <div className="flex items-center justify-between py-1 text-sm bg-sunset-golden/20 px-2 rounded-sm my-1">
            <span className="text-sunset-golden font-rye">
              #{rank} You
            </span>
            <span className="text-xs">
              {getTemperatureIcon(playerTemp)}
            </span>
          </div>
          
          {/* Players behind */}
          {playersBehind.slice(0, 2).map((player, i) => (
            <div 
              key={`behind-${i}`}
              className="flex items-center justify-between py-1 text-sm opacity-70"
            >
              <span className="text-muted-foreground">
                #{rank + i + 1} {player.name}
              </span>
              <span className="text-xs">
                {player.solved ? `${player.guessCount} guess${player.guessCount > 1 ? 'es' : ''}` : getTemperatureIcon(player.highestTemp)}
              </span>
            </div>
          ))}
        </div>
      )}
    </WoodenCard>
  );
};
