import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DesertBackground } from '@/components/DesertBackground';
import { SwingingSign } from '@/components/SwingingSign';
import { SaloonDoors } from '@/components/SaloonDoors';
import { WoodenButton } from '@/components/WoodenButton';
import { SheriffBadge } from '@/components/SheriffBadge';
import { EmojiTile } from '@/components/EmojiTile';
import { Tumbleweed } from '@/components/Tumbleweed';
import { useGameState } from '@/hooks/useGameState';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useAudio } from '@/contexts/AudioContext';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [doorsOpen, setDoorsOpen] = useState(false);
  const { currentPuzzle, streak, isComplete, isWon } = useGameState();
  const { playClick, playDoorCreak } = useSoundEffects();
  const { isMuted, toggleMute } = useAudio();

  const handleEnterSaloon = () => {
    playDoorCreak();
    setDoorsOpen(true);
    setTimeout(() => {
      navigate('/play');
    }, 800);
  };

  return (
    <DesertBackground>
      <div className="min-h-screen flex flex-col items-center px-4 py-8">
        {/* Top Status Bar */}
        <div className="w-full max-w-md flex justify-between items-start mb-8">
          <SheriffBadge count={streak} label="Streak" />
          <div className="flex flex-col items-end gap-2">
            <div className="leather-tag text-primary-foreground text-sm">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </div>
            <button
              onClick={toggleMute}
              className="text-2xl hover:scale-110 transition-transform"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>

        {/* Swinging Sign */}
        <SwingingSign 
          title="EMOJI QUEST" 
          subtitle="Daily Frontier Puzzle"
          className="mb-8"
        />

        {/* Saloon Doors with Today's Puzzle Preview */}
        <div className="mb-8">
          <SaloonDoors 
            isOpen={doorsOpen} 
            onEnter={handleEnterSaloon}
          >
            <div className="flex flex-col items-center gap-4 p-4">
              <span className="text-sm font-secular text-primary-foreground/80 uppercase tracking-wide">
                Today's Challenge
              </span>
              <div className="flex gap-2">
                {currentPuzzle.emojis.map((emoji, i) => (
                  <EmojiTile key={i} emoji={emoji} size="sm" />
                ))}
              </div>
              {isComplete && (
                <span className={`text-sm font-rye ${isWon ? 'text-desert-sage' : 'text-desert-rock'}`}>
                  {isWon ? '✓ Solved!' : '✗ Try Tomorrow'}
                </span>
              )}
            </div>
          </SaloonDoors>
        </div>

        {/* Enter Button */}
        <WoodenButton 
          variant="accent" 
          size="lg"
          onClick={() => {
            playClick();
            handleEnterSaloon();
          }}
          className="mb-6"
        >
          Enter Saloon
        </WoodenButton>

        {/* Quick Actions */}
        <div className="flex gap-4">
          <WoodenButton 
            variant="secondary" 
            size="sm"
            onClick={() => {
              playClick();
              navigate('/leaderboard');
            }}
          >
            Leaderboard
          </WoodenButton>
          <WoodenButton 
            variant="secondary" 
            size="sm"
            onClick={() => {
              playClick();
              navigate('/profile');
            }}
          >
            My Camp
          </WoodenButton>
        </div>

        {/* Tumbleweed Animation */}
        <Tumbleweed frequency={45} />

        {/* Porch Details */}
        <div className="fixed bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-wood-dark/40 to-transparent pointer-events-none" />
      </div>
    </DesertBackground>
  );
};

export default Home;
