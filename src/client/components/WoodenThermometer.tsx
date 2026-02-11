import React from 'react';
import { cn } from '@/lib/utils';
import { TemperatureLevel, getTemperatureIndex } from '@/lib/proximityCalculator';
import woodTexture from '@/assets/wood-texture.jpg';
import darkWoodTexture from '@/assets/dark-wood-texture.jpg';

interface WoodenThermometerProps {
  currentLevel: TemperatureLevel | null;
  className?: string;
}

const TEMPERATURE_LABELS = [
  { level: 'freezing' as const, label: 'Freezing', color: 'bg-sky-400', icon: '❄️' },
  { level: 'cold' as const, label: 'Cold', color: 'bg-sky-300', icon: '🌬️' },
  { level: 'warm' as const, label: 'Warm', color: 'bg-sunset-orange', icon: '☀️' },
  { level: 'hot' as const, label: 'Hot', color: 'bg-desert-rock', icon: '🔥' },
  { level: 'correct' as const, label: 'Bullseye', color: 'bg-sunset-golden', icon: '⭐' },
];

export const WoodenThermometer: React.FC<WoodenThermometerProps> = ({
  currentLevel,
  className,
}) => {
  const currentIndex = currentLevel ? getTemperatureIndex(currentLevel) : -1;
  const fillPercentage = currentLevel ? ((currentIndex + 1) / 5) * 100 : 0;

  return (
    <div className={cn('flex flex-col items-center', className)}>
      {/* Thermometer frame */}
      <div 
        className="relative w-12 rounded-t-full rounded-b-lg shadow-wood"
        style={{
          backgroundImage: `url(${darkWoodTexture})`,
          backgroundSize: 'cover',
          height: '200px',
        }}
      >
        {/* Inner glass tube area */}
        <div className="absolute inset-2 bg-wood-light/30 rounded-t-full rounded-b-sm overflow-hidden">
          {/* Mercury/liquid fill */}
          <div 
            className="absolute bottom-0 left-0 right-0 transition-all duration-700 ease-out rounded-t-sm"
            style={{
              height: `${fillPercentage}%`,
              background: currentLevel === 'correct' 
                ? 'linear-gradient(to top, hsl(var(--golden)), hsl(var(--sunset-orange)))'
                : currentLevel === 'hot'
                ? 'linear-gradient(to top, hsl(var(--red-rock)), hsl(var(--sunset-orange)))'
                : currentLevel === 'warm'
                ? 'linear-gradient(to top, hsl(var(--sunset-orange)), hsl(var(--golden)))'
                : currentLevel === 'cold'
                ? 'linear-gradient(to top, hsl(210 80% 70%), hsl(200 70% 80%))'
                : 'linear-gradient(to top, hsl(200 90% 60%), hsl(210 80% 70%))',
            }}
          >
            {/* Animated bubbles/shimmer effect */}
            {currentLevel && currentIndex >= 2 && (
              <div className="absolute inset-0 animate-pulse opacity-50 bg-gradient-to-t from-transparent to-white/20" />
            )}
          </div>
        </div>

        {/* Temperature notches */}
        <div className="absolute right-0 top-2 bottom-2 w-3 flex flex-col justify-between">
          {[...TEMPERATURE_LABELS].reverse().map((temp, i) => (
            <div 
              key={temp.level}
              className={cn(
                'flex items-center justify-center text-xs transition-all duration-300',
                currentIndex >= (4 - i) ? 'opacity-100 scale-110' : 'opacity-50'
              )}
            >
              <span className="text-[10px]">{temp.icon}</span>
            </div>
          ))}
        </div>

        {/* Bulb at bottom */}
        <div 
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full shadow-wood transition-all duration-500"
          style={{
            backgroundImage: `url(${darkWoodTexture})`,
            backgroundSize: 'cover',
          }}
        >
          <div 
            className={cn(
              'absolute inset-1 rounded-full transition-colors duration-500',
              currentLevel === 'correct' ? 'bg-sunset-golden animate-pulse' :
              currentLevel === 'hot' ? 'bg-desert-rock' :
              currentLevel === 'warm' ? 'bg-sunset-orange' :
              currentLevel === 'cold' ? 'bg-sky-300' :
              currentLevel === 'freezing' ? 'bg-sky-400' :
              'bg-wood-light/50'
            )}
          />
        </div>
      </div>

      {/* Label below */}
      <div 
        className="mt-4 px-2 py-1 rounded-sm text-xs font-secular text-center"
        style={{
          backgroundImage: `url(${woodTexture})`,
          backgroundSize: 'cover',
        }}
      >
        <span className="carved-text text-[10px]">
          {currentLevel ? TEMPERATURE_LABELS[currentIndex].label : 'Make a guess'}
        </span>
      </div>
    </div>
  );
};
