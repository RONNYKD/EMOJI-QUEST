import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { DesertBackground } from '@/components/DesertBackground';
import { SwingingSign } from '@/components/SwingingSign';
import { WoodenCard } from '@/components/WoodenCard';
import { WoodenButton } from '@/components/WoodenButton';
import { SheriffBadge } from '@/components/SheriffBadge';
import { RankDisplay } from '@/components/RankDisplay';
import { useGameState } from '@/hooks/useGameState';
import { calculateRanking, calculateScore } from '@/lib/rankingSystem';

interface Confetti {
  id: number;
  x: number;
  type: 'coin' | 'star' | 'chip';
  delay: number;
  duration: number;
}

const Victory: React.FC = () => {
  const navigate = useNavigate();
  const { streak, totalSolved, guesses, currentPuzzle, highestTemperature } = useGameState();
  const [confetti, setConfetti] = useState<Confetti[]>([]);
  const [showContent, setShowContent] = useState(false);

  // Calculate ranking
  const ranking = useMemo(() => {
    const playerScore = calculateScore(true, guesses.length, 'correct');
    return calculateRanking(
      playerScore,
      true,
      guesses.length,
      'correct',
      currentPuzzle.id
    );
  }, [guesses.length, currentPuzzle.id]);

  // Get the winning guess
  const winningGuess = useMemo(() => {
    const correctGuess = guesses.find(g => g.temperature === 'correct');
    return correctGuess?.guess || currentPuzzle.answer;
  }, [guesses, currentPuzzle.answer]);

  useEffect(() => {
    // Generate confetti
    const items: Confetti[] = [];
    for (let i = 0; i < 30; i++) {
      items.push({
        id: i,
        x: Math.random() * 100,
        type: ['coin', 'star', 'chip'][Math.floor(Math.random() * 3)] as 'coin' | 'star' | 'chip',
        delay: Math.random() * 2,
        duration: 2 + Math.random() * 2,
      });
    }
    setConfetti(items);

    // Show content after initial celebration
    setTimeout(() => setShowContent(true), 500);
  }, []);

  const getConfettiEmoji = (type: string) => {
    switch (type) {
      case 'coin': return '🪙';
      case 'star': return '⭐';
      case 'chip': return '🎰';
      default: return '✨';
    }
  };

  const pointsEarned = Math.max(100 - (guesses.length - 1) * 20, 20);

  return (
    <DesertBackground>
      {/* Confetti Layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-10">
        {confetti.map((item) => (
          <div
            key={item.id}
            className="absolute text-2xl animate-bounce-subtle"
            style={{
              left: `${item.x}%`,
              top: '-50px',
              animation: `fall ${item.duration}s ease-in ${item.delay}s forwards`,
            }}
          >
            {getConfettiEmoji(item.type)}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes fall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
        }
      `}</style>

      <div className="min-h-screen flex flex-col items-center px-4 py-8">
        {/* Victory Sign */}
        <SwingingSign 
          title="WELL DONE" 
          subtitle="Partner!"
          className="mb-8"
        />

        {showContent && (
          <div className="w-full max-w-md animate-slide-up">
            {/* Reward Card */}
            <WoodenCard variant="sign" className="mb-6">
              <div className="text-center">
                <span className="font-rye text-2xl text-sunset-golden block mb-4">
                  🎉 Puzzle Solved! 🎉
                </span>
                
                <div className="flex justify-center gap-4 mb-4">
                  <div className="flex flex-col items-center">
                    <span className="text-4xl mb-1">🪙</span>
                    <span className="font-rye text-xl text-sunset-golden">+{pointsEarned}</span>
                    <span className="text-xs text-muted-foreground">Points</span>
                  </div>
                </div>

                <div className="leather-tag inline-block">
                  <span className="text-primary-foreground text-sm">
                    Solved in {guesses.length} {guesses.length === 1 ? 'guess' : 'guesses'}!
                  </span>
                </div>
              </div>
            </WoodenCard>

            {/* Ranking Display */}
            <div className="mb-6">
              <RankDisplay 
                ranking={ranking}
                playerGuess={winningGuess}
                playerTemp="correct"
              />
            </div>

            {/* Stats */}
            <WoodenCard variant="panel" className="mb-6">
              <div className="flex justify-around">
                <SheriffBadge count={streak} label="Day Streak" />
                <SheriffBadge count={totalSolved} label="Total Solved" />
              </div>
            </WoodenCard>

            {/* Answer Reveal */}
            <WoodenCard variant="tile" className="mb-6 text-center">
              <span className="carved-text text-sm block mb-2">The Answer Was</span>
              <span className="font-rye text-2xl text-foreground capitalize">
                {currentPuzzle.answer}
              </span>
              <div className="flex justify-center gap-2 mt-3">
                {currentPuzzle.emojis.map((emoji, i) => (
                  <span key={i} className="text-2xl">{emoji}</span>
                ))}
              </div>
            </WoodenCard>

            {/* Actions */}
            <div className="space-y-3">
              <WoodenButton 
                variant="accent" 
                size="lg" 
                className="w-full"
                onClick={() => navigate('/workshop')}
              >
                Create Your Own Puzzle
              </WoodenButton>
              
              <WoodenButton 
                variant="secondary" 
                size="md" 
                className="w-full"
                onClick={() => navigate('/leaderboard')}
              >
                View Leaderboard
              </WoodenButton>
              
              <WoodenButton 
                variant="secondary" 
                size="md" 
                className="w-full"
                onClick={() => navigate('/')}
              >
                Return to Saloon
              </WoodenButton>
            </div>
          </div>
        )}
      </div>
    </DesertBackground>
  );
};

export default Victory;
