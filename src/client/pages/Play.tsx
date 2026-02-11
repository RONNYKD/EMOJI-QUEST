import React, { useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { DesertBackground } from '@/components/DesertBackground';
import { WoodenCard } from '@/components/WoodenCard';
import { WoodenButton } from '@/components/WoodenButton';
import { EmojiTile } from '@/components/EmojiTile';
import { PositionBadge } from '@/components/PositionBadge';
import { TemperatureFeedback } from '@/components/TemperatureFeedback';
import { GuessHistoryPlank } from '@/components/GuessHistoryPlank';
import { RankDisplay } from '@/components/RankDisplay';
import { useGameState } from '@/hooks/useGameState';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { calculateProximity, TemperatureResult } from '@/lib/proximityCalculator';
import { calculateRanking, calculateScore, RankingResult } from '@/lib/rankingSystem';
import { ArrowLeft } from 'lucide-react';

const Play: React.FC = () => {
  const navigate = useNavigate();
  const {
    currentPuzzle,
    guesses,
    isComplete,
    isWon,
    submitGuess,
    recordGuess,
    maxGuesses,
    remainingGuesses,
    highestTemperature,
    lastGuessTemperature
  } = useGameState();
  const { playClick } = useSoundEffects();
  const [currentGuess, setCurrentGuess] = useState('');
  const [feedbackResult, setFeedbackResult] = useState<TemperatureResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate ranking based on current state
  const ranking: RankingResult | null = useMemo(() => {
    if (guesses.length === 0) return null;

    const bestGuess = guesses.reduce((best, current) =>
      current.score > best.score ? current : best
    , guesses[0]);

    const playerScore = calculateScore(
      isWon,
      guesses.length,
      highestTemperature || 'freezing'
    );

    return calculateRanking(
      playerScore,
      isWon,
      guesses.length,
      highestTemperature || 'freezing',
      currentPuzzle.id
    );
  }, [guesses, isWon, highestTemperature, currentPuzzle.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentGuess.trim() || isComplete || isSubmitting) return;
    setIsSubmitting(true);

    const guessText = currentGuess;
    setCurrentGuess('');

    try {
      let result: { level: string; score: number; message?: string };

      // Try server-side AI proximity check
      try {
        const response = await fetch('/api/check-proximity', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ guess: guessText, answer: currentPuzzle.answer }),
        });

        if (response.ok) {
          result = await response.json();
        } else {
          // Fallback to client-side calculator
          const clientResult = calculateProximity(guessText.toLowerCase().trim(), currentPuzzle.answer);
          result = { level: clientResult.level, score: clientResult.score };
        }
      } catch {
        // Network error - fallback to client-side
        const clientResult = calculateProximity(guessText.toLowerCase().trim(), currentPuzzle.answer);
        result = { level: clientResult.level, score: clientResult.score };
      }

      // Record guess SYNCHRONOUSLY to localStorage before navigation
      recordGuess(guessText, { level: result.level as any, score: result.score });

      // Navigate to shooting animation
      navigate('/shooting-animation', {
        state: {
          proximityLevel: result.level,
          proximityScore: result.score,
          guess: guessText,
          isCorrect: result.level === 'correct',
          puzzleId: currentPuzzle.id,
        },
        replace: false,
      });
    } catch (error) {
      console.error('Submit error:', error);
      // Ultimate fallback
      const clientResult = calculateProximity(guessText.toLowerCase().trim(), currentPuzzle.answer);
      recordGuess(guessText, { level: clientResult.level, score: clientResult.score });
      navigate('/shooting-animation', {
        state: {
          proximityLevel: clientResult.level,
          proximityScore: clientResult.score,
          guess: guessText,
          isCorrect: clientResult.level === 'correct',
          puzzleId: currentPuzzle.id,
        },
        replace: false,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDismissFeedback = useCallback(() => {
    setFeedbackResult(null);
  }, []);

  // Get best guess for ranking display
  const bestGuess = useMemo(() => {
    if (guesses.length === 0) return null;
    return guesses.reduce((best, current) => 
      current.score > best.score ? current : best
    , guesses[0]);
  }, [guesses]);

  return (
    <DesertBackground>
      <div className="min-h-screen flex flex-col px-4 py-6">
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-6">
          <button 
            onClick={() => {
              playClick();
              navigate('/');
            }}
            className="flex items-center gap-2 text-primary-foreground hover:text-accent transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-secular text-sm">Exit</span>
          </button>
          
          <div className="leather-tag text-primary-foreground text-xs">
            Round {guesses.length + 1} of {maxGuesses}
          </div>
        </div>

        {/* Main Game Layout */}
        <div className="flex-1 flex gap-4 max-w-4xl mx-auto w-full">
          {/* Position Badge - Left Side (Desktop) */}
          <div className="hidden sm:flex flex-col items-center justify-center">
            <PositionBadge lastGuessTemperature={lastGuessTemperature} />
          </div>

          {/* Center Game Area */}
          <div className="flex-1 flex flex-col items-center justify-center">
            {/* Puzzle Display */}
            <WoodenCard variant="sign" className="w-full max-w-lg mb-6">
              <div className="text-center mb-4">
                <span className="carved-text text-lg">Today's Puzzle</span>
              </div>
              
              {/* Emoji Row */}
              <div className="flex justify-center gap-3 mb-4 flex-wrap">
                {currentPuzzle.emojis.map((emoji, i) => (
                  <EmojiTile 
                    key={i} 
                    emoji={emoji} 
                    size="lg"
                    className="animate-fade-in"
                    style={{ animationDelay: `${i * 0.1}s` } as React.CSSProperties}
                  />
                ))}
              </div>

              {/* Rope connecting tiles */}
              <div className="flex justify-center">
                <div className="w-3/4 h-1 bg-material-rope rounded-full shadow-sm" />
              </div>
            </WoodenCard>

            {/* Mobile Position Badge - Shows above input on mobile */}
            <div className="sm:hidden flex justify-center mb-4">
              <PositionBadge lastGuessTemperature={lastGuessTemperature} className="scale-90" />
            </div>

            {/* Input Area */}
            {!isComplete && (
              <form onSubmit={handleSubmit} className="w-full max-w-lg mb-6">
                <WoodenCard variant="panel" className="w-full">
                  <label className="block mb-2">
                    <span className="carved-text text-sm">Your Guess</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={currentGuess}
                      onChange={(e) => setCurrentGuess(e.target.value)}
                      placeholder="What do these emojis mean?"
                      className="w-full px-4 py-3 bg-wood-light/50 border-2 border-wood-dark rounded-sm font-secular text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-metal-brass"
                      autoComplete="off"
                      disabled={isComplete || isSubmitting}
                    />
                  </div>
                </WoodenCard>

                <WoodenButton
                  type="submit"
                  variant="accent"
                  size="lg"
                  className="w-full mt-4"
                  disabled={!currentGuess.trim() || isComplete || isSubmitting}
                >
                  {isSubmitting ? 'Checking...' : '🔫 Fire Your Guess'}
                </WoodenButton>
              </form>
            )}

            {/* Guess History with Temperature */}
            {guesses.length > 0 && (
              <WoodenCard variant="tile" className="w-full max-w-lg">
                <span className="carved-text text-sm block mb-3">Previous Guesses</span>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {guesses.map((guessData, i) => (
                    <GuessHistoryPlank 
                      key={i}
                      guess={guessData.guess}
                      temperature={guessData.temperature}
                      attemptNumber={i + 1}
                      isLatest={i === guesses.length - 1}
                      className="animate-fade-in"
                      style={{ animationDelay: `${i * 0.05}s` }}
                    />
                  ))}
                </div>
              </WoodenCard>
            )}

            {/* Game Over - Lost */}
            {isComplete && !isWon && (
              <WoodenCard variant="sign" className="w-full max-w-lg text-center mt-4">
                <span className="font-rye text-xl text-desert-rock block mb-2">
                  Better Luck Tomorrow!
                </span>
                <span className="font-secular text-muted-foreground">
                  The answer was: <strong className="text-sunset-golden">{currentPuzzle.answer}</strong>
                </span>
                
                {/* Show ranking even on loss */}
                {ranking && bestGuess && (
                  <div className="mt-4">
                    <RankDisplay 
                      ranking={ranking}
                      playerGuess={bestGuess.guess}
                      playerTemp={bestGuess.temperature}
                    />
                  </div>
                )}
                
                <WoodenButton 
                  variant="secondary" 
                  size="md" 
                  className="mt-4"
                  onClick={() => {
                    playClick();
                    navigate('/');
                  }}
                >
                  Return to Saloon
                </WoodenButton>
              </WoodenCard>
            )}

            {/* Remaining Attempts */}
            {!isComplete && (
              <div className="mt-4 flex gap-2">
                {[...Array(maxGuesses)].map((_, i) => (
                  <div 
                    key={i}
                    className={`w-3 h-3 rounded-full transition-colors ${
                      i < remainingGuesses 
                        ? 'bg-sunset-golden' 
                        : 'bg-wood-dark/30'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Right Side - Ranking (Desktop) */}
          {ranking && bestGuess && !isComplete && (
            <div className="hidden lg:block w-64">
              <RankDisplay 
                ranking={ranking}
                playerGuess={bestGuess.guess}
                playerTemp={bestGuess.temperature}
              />
            </div>
          )}
        </div>

        {/* Mobile Ranking - Below main content */}
        {ranking && bestGuess && !isComplete && (
          <div className="lg:hidden mt-6 max-w-lg mx-auto w-full">
            <RankDisplay 
              ranking={ranking}
              playerGuess={bestGuess.guess}
              playerTemp={bestGuess.temperature}
            />
          </div>
        )}

        {/* Temperature Feedback Overlay */}
        <TemperatureFeedback 
          result={feedbackResult} 
          onDismiss={handleDismissFeedback} 
        />

        {/* Lantern glow effect at edges */}
        <div className="fixed top-0 left-0 w-32 h-32 bg-sunset-orange/10 blur-3xl pointer-events-none animate-lantern" />
        <div className="fixed top-0 right-0 w-32 h-32 bg-sunset-orange/10 blur-3xl pointer-events-none animate-lantern" style={{ animationDelay: '1s' }} />
      </div>
    </DesertBackground>
  );
};

export default Play;
