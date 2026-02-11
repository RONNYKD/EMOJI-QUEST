import React from 'react';
import desertBg from '@/assets/desert-background.jpg';

type TimeOfDay = 'dawn' | 'noon' | 'sunset' | 'night';

interface DesertBackgroundProps {
  children: React.ReactNode;
}

const getTimeOfDay = (): TimeOfDay => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'noon';
  if (hour >= 17 && hour < 20) return 'sunset';
  return 'night';
};

const timeOverlays: Record<TimeOfDay, string> = {
  dawn: 'linear-gradient(to bottom, rgba(255, 182, 193, 0.3), rgba(255, 218, 185, 0.2), transparent)',
  noon: 'linear-gradient(to bottom, rgba(135, 206, 235, 0.15), transparent)',
  sunset: 'linear-gradient(to bottom, rgba(255, 140, 66, 0.35), rgba(205, 92, 92, 0.2), transparent)',
  night: 'linear-gradient(to bottom, rgba(25, 25, 60, 0.7), rgba(40, 40, 80, 0.5), rgba(25, 25, 60, 0.6))',
};

export const DesertBackground: React.FC<DesertBackgroundProps> = ({ children }) => {
  const timeOfDay = getTimeOfDay();
  const overlay = timeOverlays[timeOfDay];

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* Base desert image */}
      <div 
        className="fixed inset-0 bg-cover bg-center bg-no-repeat -z-20"
        style={{ backgroundImage: `url(${desertBg})` }}
      />
      
      {/* Time-based overlay */}
      <div 
        className="fixed inset-0 -z-10 transition-all duration-[180000ms]"
        style={{ background: overlay }}
      />
      
      {/* Dust particles overlay */}
      <div className="fixed inset-0 -z-5 dust-particles opacity-30 pointer-events-none" />
      
      {/* Stars, Moon, and Shooting Stars for night mode */}
      {timeOfDay === 'night' && (
        <div className="fixed inset-0 -z-5 pointer-events-none overflow-hidden">
          {/* Static twinkling stars */}
          {[...Array(80)].map((_, i) => (
            <div
              key={`star-${i}`}
              className="absolute rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 50}%`,
                width: `${Math.random() * 2 + 1}px`,
                height: `${Math.random() * 2 + 1}px`,
                backgroundColor: i % 5 === 0 ? '#fffacd' : '#ffffff',
                animation: `twinkle ${2 + Math.random() * 3}s ease-in-out infinite`,
                animationDelay: `${Math.random() * 5}s`,
                opacity: Math.random() * 0.5 + 0.5,
                boxShadow: i % 10 === 0 ? '0 0 4px 1px rgba(255,255,255,0.5)' : 'none',
              }}
            />
          ))}
          
          {/* Realistic Moon */}
          <div 
            className="absolute"
            style={{
              right: '12%',
              top: '8%',
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #fffef0 0%, #f5f3c4 30%, #e8e4a8 60%, #d4cf8a 100%)',
              boxShadow: '0 0 40px 15px rgba(255,250,200,0.3), 0 0 80px 30px rgba(255,250,200,0.15), inset -8px -6px 20px rgba(0,0,0,0.15)',
            }}
          >
            {/* Moon craters */}
            <div 
              className="absolute rounded-full"
              style={{
                left: '20%',
                top: '25%',
                width: '12px',
                height: '12px',
                background: 'radial-gradient(circle, rgba(180,175,140,0.4) 0%, transparent 70%)',
              }}
            />
            <div 
              className="absolute rounded-full"
              style={{
                left: '55%',
                top: '40%',
                width: '18px',
                height: '18px',
                background: 'radial-gradient(circle, rgba(180,175,140,0.3) 0%, transparent 70%)',
              }}
            />
            <div 
              className="absolute rounded-full"
              style={{
                left: '35%',
                top: '60%',
                width: '10px',
                height: '10px',
                background: 'radial-gradient(circle, rgba(180,175,140,0.35) 0%, transparent 70%)',
              }}
            />
          </div>
          
          {/* Shooting Stars */}
          <div 
            className="absolute animate-shooting-star-1"
            style={{
              left: '10%',
              top: '15%',
            }}
          >
            <div 
              className="w-1 h-1 bg-white rounded-full"
              style={{
                boxShadow: '0 0 6px 2px rgba(255,255,255,0.8), -30px 0 20px 1px rgba(255,255,255,0.4), -60px 0 30px 0px rgba(255,255,255,0.2)',
              }}
            />
          </div>
          <div 
            className="absolute animate-shooting-star-2"
            style={{
              left: '60%',
              top: '10%',
            }}
          >
            <div 
              className="w-1 h-1 bg-white rounded-full"
              style={{
                boxShadow: '0 0 6px 2px rgba(255,255,255,0.8), -30px 0 20px 1px rgba(255,255,255,0.4), -60px 0 30px 0px rgba(255,255,255,0.2)',
              }}
            />
          </div>
          <div 
            className="absolute animate-shooting-star-3"
            style={{
              left: '35%',
              top: '20%',
            }}
          >
            <div 
              className="w-0.5 h-0.5 bg-white rounded-full"
              style={{
                boxShadow: '0 0 4px 1px rgba(255,255,255,0.7), -20px 0 15px 1px rgba(255,255,255,0.3)',
              }}
            />
          </div>
        </div>
      )}
      
      {/* Content */}
      <div className="relative z-0">
        {children}
      </div>
    </div>
  );
};
