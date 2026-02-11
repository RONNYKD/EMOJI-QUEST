import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { TemperatureLevel, TemperatureResult } from '@/lib/proximityCalculator';
import woodTexture from '@/assets/wood-texture.jpg';

interface TemperatureFeedbackProps {
  result: TemperatureResult | null;
  onDismiss: () => void;
}

const LEVEL_STYLES: Record<TemperatureLevel, { bg: string; border: string; textColor: string }> = {
  freezing: {
    bg: 'from-sky-400/20 to-sky-600/20',
    border: 'border-sky-400',
    textColor: 'text-sky-100',
  },
  cold: {
    bg: 'from-sky-300/20 to-sky-500/20',
    border: 'border-sky-300',
    textColor: 'text-sky-100',
  },
  warm: {
    bg: 'from-sunset-orange/20 to-sunset-golden/20',
    border: 'border-sunset-orange',
    textColor: 'text-sunset-golden',
  },
  hot: {
    bg: 'from-desert-rock/30 to-sunset-orange/30',
    border: 'border-desert-rock',
    textColor: 'text-sunset-golden',
  },
  correct: {
    bg: 'from-sunset-golden/30 to-desert-sage/30',
    border: 'border-sunset-golden',
    textColor: 'text-sunset-golden',
  },
};

export const TemperatureFeedback: React.FC<TemperatureFeedbackProps> = ({
  result,
  onDismiss,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (result) {
      setIsVisible(true);
      setIsExiting(false);

      const timer = setTimeout(() => {
        setIsExiting(true);
        setTimeout(() => {
          setIsVisible(false);
          onDismiss();
        }, 300);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [result, onDismiss]);

  if (!result || !isVisible) return null;

  const styles = LEVEL_STYLES[result.level];

  return (
    <div 
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 pointer-events-none"
      onClick={() => {
        setIsExiting(true);
        setTimeout(() => {
          setIsVisible(false);
          onDismiss();
        }, 300);
      }}
    >
      {/* Hanging rope */}
      <div 
        className={cn(
          'flex flex-col items-center transition-transform duration-300',
          isExiting ? '-translate-y-full' : 'translate-y-0 animate-swing'
        )}
        style={{ 
          animationDuration: '3s',
          transformOrigin: 'top center',
        }}
      >
        {/* Rope */}
        <div className="w-1 h-8 bg-material-rope rounded-full shadow-sm" />
        
        {/* Wooden sign */}
        <div 
          className={cn(
            'relative px-6 py-4 rounded-sm shadow-wood-lifted border-4',
            styles.border
          )}
          style={{
            backgroundImage: `linear-gradient(135deg, ${styles.bg.replace('from-', 'hsl(var(--wood-medium)) 0%, ').replace(' to-', ', hsl(var(--wood-dark)) 100%')}), url(${woodTexture})`,
            backgroundSize: 'cover',
            backgroundBlendMode: 'overlay',
          }}
        >
          {/* Nail heads */}
          <span className="nail-head -top-1 left-3" />
          <span className="nail-head -top-1 right-3" />

          {/* Icon */}
          <div className="text-4xl text-center mb-2 animate-bounce-subtle">
            {result.icon}
          </div>

          {/* Message */}
          <div className={cn('font-rye text-xl text-center', styles.textColor)}>
            {result.message}
          </div>

          {/* Score indicator for non-correct */}
          {result.level !== 'correct' && (
            <div className="mt-2 flex justify-center gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <div 
                  key={i}
                  className={cn(
                    'w-2 h-2 rounded-full transition-colors',
                    i <= ['freezing', 'cold', 'warm', 'hot', 'correct'].indexOf(result.level)
                      ? result.level === 'hot' ? 'bg-desert-rock' 
                        : result.level === 'warm' ? 'bg-sunset-orange'
                        : 'bg-sky-400'
                      : 'bg-wood-dark/30'
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Board tint flash overlay */}
      <div 
        className={cn(
          'absolute inset-0 pointer-events-none transition-opacity duration-500',
          isExiting ? 'opacity-0' : 'opacity-100'
        )}
        style={{
          background: result.level === 'correct' 
            ? 'radial-gradient(circle at center, hsla(var(--golden), 0.2), transparent 70%)'
            : result.level === 'hot'
            ? 'radial-gradient(circle at center, hsla(var(--red-rock), 0.15), transparent 70%)'
            : result.level === 'warm'
            ? 'radial-gradient(circle at center, hsla(var(--sunset-orange), 0.1), transparent 70%)'
            : 'radial-gradient(circle at center, hsla(200, 80%, 60%, 0.1), transparent 70%)',
        }}
      />
    </div>
  );
};
