import React from 'react';
import { cn } from '@/lib/utils';
import darkWoodTexture from '@/assets/dark-wood-texture.jpg';

interface SwingingSignProps {
  title: string;
  subtitle?: string;
  className?: string;
}

export const SwingingSign: React.FC<SwingingSignProps> = ({
  title,
  subtitle,
  className,
}) => {
  return (
    <div className={cn('flex flex-col items-center', className)}>
      {/* Rope/chain visual */}
      <div className="flex justify-center gap-32">
        <div className="w-1 h-8 bg-gradient-to-b from-material-rope via-wood-aged to-material-rope rounded-full shadow-sm" />
        <div className="w-1 h-8 bg-gradient-to-b from-material-rope via-wood-aged to-material-rope rounded-full shadow-sm" />
      </div>
      
      {/* Sign */}
      <div 
        className="animate-swing origin-top"
        style={{ transformOrigin: 'top center' }}
      >
        <div 
          className="relative px-8 py-6 rounded-sm border-4 border-wood-dark shadow-wood-lifted"
          style={{
            backgroundImage: `linear-gradient(to bottom, rgba(255,255,255,0.08), rgba(0,0,0,0.15)), url(${darkWoodTexture})`,
            backgroundSize: 'cover',
            backgroundBlendMode: 'overlay',
          }}
        >
          {/* Corner metal brackets */}
          <div className="absolute top-0 left-0 w-4 h-4 border-l-2 border-t-2 border-metal-brass" />
          <div className="absolute top-0 right-0 w-4 h-4 border-r-2 border-t-2 border-metal-brass" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-l-2 border-b-2 border-metal-brass" />
          <div className="absolute bottom-0 right-0 w-4 h-4 border-r-2 border-b-2 border-metal-brass" />
          
          {/* Nail heads */}
          <span className="nail-head top-2 left-2" />
          <span className="nail-head top-2 right-2" />
          <span className="nail-head bottom-2 left-2" />
          <span className="nail-head bottom-2 right-2" />
          
          <h1 className="text-3xl md:text-4xl font-rye text-sunset-golden drop-shadow-lg text-center tracking-wider">
            {title}
          </h1>
          
          {subtitle && (
            <div className="mt-3 flex justify-center">
              <span className="leather-tag text-sm font-secular text-primary-foreground tracking-wide">
                {subtitle}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
