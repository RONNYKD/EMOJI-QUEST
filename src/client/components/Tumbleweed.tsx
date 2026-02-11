import React, { useState, useEffect } from 'react';

interface TumbleweedProps {
  frequency?: number; // How often to show (in seconds)
}

export const Tumbleweed: React.FC<TumbleweedProps> = ({ frequency = 30 }) => {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Initial delay before first tumbleweed
    const initialDelay = setTimeout(() => {
      setIsAnimating(true);
    }, 3000);

    const interval = setInterval(() => {
      setIsAnimating(true);
      // Reset after animation completes
      setTimeout(() => setIsAnimating(false), 15000);
    }, frequency * 1000);

    return () => {
      clearTimeout(initialDelay);
      clearInterval(interval);
    };
  }, [frequency]);

  if (!isAnimating) return null;

  return (
    <div 
      className="fixed bottom-20 pointer-events-none animate-tumbleweed z-10"
      style={{ left: '-100px' }}
    >
      {/* Realistic tumbleweed made with CSS */}
      <div 
        className="w-14 h-14 rounded-full relative"
        style={{
          background: 'radial-gradient(circle at 30% 30%, #c4a574 0%, #8b7355 40%, #6b5344 70%, #4a3c2f 100%)',
          boxShadow: 'inset -4px -4px 8px rgba(0,0,0,0.4), inset 2px 2px 4px rgba(255,255,255,0.1)',
        }}
      >
        {/* Tumbleweed texture - tangled branches */}
        <div 
          className="absolute inset-1 rounded-full"
          style={{
            background: `
              repeating-conic-gradient(
                from 0deg,
                transparent 0deg 10deg,
                rgba(139,115,85,0.6) 10deg 12deg,
                transparent 12deg 25deg
              ),
              repeating-conic-gradient(
                from 45deg,
                transparent 0deg 8deg,
                rgba(107,83,68,0.5) 8deg 10deg,
                transparent 10deg 20deg
              )
            `,
            filter: 'blur(0.5px)',
          }}
        />
        {/* Inner darker core */}
        <div 
          className="absolute rounded-full"
          style={{
            left: '25%',
            top: '25%',
            width: '50%',
            height: '50%',
            background: 'radial-gradient(circle, rgba(74,60,47,0.8) 0%, transparent 70%)',
          }}
        />
        {/* Highlight for 3D effect */}
        <div 
          className="absolute rounded-full"
          style={{
            left: '15%',
            top: '15%',
            width: '30%',
            height: '30%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)',
          }}
        />
      </div>
    </div>
  );
};
