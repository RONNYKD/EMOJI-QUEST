import React from 'react';
import darkWoodTexture from '@/assets/dark-wood-texture.jpg';

interface SaloonDoorsProps {
  isOpen?: boolean;
  onEnter?: () => void;
  children?: React.ReactNode;
}

export const SaloonDoors: React.FC<SaloonDoorsProps> = ({
  isOpen = false,
  onEnter,
  children,
}) => {
  return (
    <div className="relative w-full max-w-sm mx-auto h-80 perspective-1000">
      {/* Door frame */}
      <div 
        className="absolute inset-0 border-8 border-wood-dark rounded-t-lg"
        style={{
          backgroundImage: `url(${darkWoodTexture})`,
          backgroundSize: 'cover',
        }}
      />
      
      {/* Content visible through doors */}
      <div className="absolute inset-4 flex items-center justify-center bg-wood-dark/50 rounded">
        {children}
      </div>
      
      {/* Left door */}
      <div
        className="absolute left-2 top-2 bottom-2 w-[calc(50%-8px)] transition-transform duration-700 ease-out origin-left"
        style={{
          backgroundImage: `linear-gradient(to right, rgba(0,0,0,0.1), transparent), url(${darkWoodTexture})`,
          backgroundSize: 'cover',
          transform: isOpen ? 'rotateY(-75deg)' : 'rotateY(-15deg)',
          transformStyle: 'preserve-3d',
          boxShadow: isOpen 
            ? '8px 0 20px rgba(0,0,0,0.5)' 
            : '4px 0 10px rgba(0,0,0,0.3)',
        }}
        onClick={onEnter}
      >
        {/* Door planks */}
        <div className="absolute inset-0 flex flex-col justify-between p-2 pointer-events-none">
          {[...Array(5)].map((_, i) => (
            <div 
              key={i}
              className="h-[18%] border-b border-wood-dark/30 last:border-0"
            />
          ))}
        </div>
        {/* Door hinge */}
        <div className="absolute left-0 top-4 w-2 h-8 bg-metal-iron rounded-r" />
        <div className="absolute left-0 bottom-4 w-2 h-8 bg-metal-iron rounded-r" />
      </div>
      
      {/* Right door */}
      <div
        className="absolute right-2 top-2 bottom-2 w-[calc(50%-8px)] transition-transform duration-700 ease-out origin-right cursor-pointer"
        style={{
          backgroundImage: `linear-gradient(to left, rgba(0,0,0,0.1), transparent), url(${darkWoodTexture})`,
          backgroundSize: 'cover',
          transform: isOpen ? 'rotateY(75deg)' : 'rotateY(15deg)',
          transformStyle: 'preserve-3d',
          boxShadow: isOpen 
            ? '-8px 0 20px rgba(0,0,0,0.5)' 
            : '-4px 0 10px rgba(0,0,0,0.3)',
        }}
        onClick={onEnter}
      >
        {/* Door planks */}
        <div className="absolute inset-0 flex flex-col justify-between p-2 pointer-events-none">
          {[...Array(5)].map((_, i) => (
            <div 
              key={i}
              className="h-[18%] border-b border-wood-dark/30 last:border-0"
            />
          ))}
        </div>
        {/* Door hinge */}
        <div className="absolute right-0 top-4 w-2 h-8 bg-metal-iron rounded-l" />
        <div className="absolute right-0 bottom-4 w-2 h-8 bg-metal-iron rounded-l" />
      </div>
    </div>
  );
};
