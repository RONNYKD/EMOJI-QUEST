import { useState, useCallback, useEffect } from 'react';
import { calculateProximity, TemperatureResult, TemperatureLevel } from '@/lib/proximityCalculator';
import { useUser } from '@/contexts/UserContext';

interface Puzzle {
  id: string;
  emojis: string[];
  answer: string;
  hints: string[];
}

// Daily puzzles - in production, these would come from an API
const DAILY_PUZZLES: Puzzle[] = [
  { id: '1', emojis: ['🤠', '🌵', '🐎', '🌅'], answer: 'cowboy', hints: ['Western rider', 'Rides into sunset'] },
  { id: '2', emojis: ['🏜️', '💰', '🔫', '🚂'], answer: 'train robbery', hints: ['Wild West crime', 'Jesse James style'] },
  { id: '3', emojis: ['⭐', '🛡️', '👮', '🏛️'], answer: 'sheriff', hints: ['Law enforcement', 'Wears a badge'] },
  { id: '4', emojis: ['🍺', '🎰', '🎵', '💃'], answer: 'saloon', hints: ['Western bar', 'Swinging doors'] },
  { id: '5', emojis: ['💎', '⛏️', '🏔️', '🤑'], answer: 'gold rush', hints: ['1849 California', 'Strike it rich'] },
];

export interface GuessWithTemperature {
  guess: string;
  temperature: TemperatureLevel;
  score: number;
}

interface GameState {
  currentPuzzle: Puzzle;
  guesses: GuessWithTemperature[];
  isComplete: boolean;
  isWon: boolean;
  streak: number;
  totalSolved: number;
  highestTemperature: TemperatureLevel | null;
}

const getTodaysPuzzle = (): Puzzle => {
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));
  return DAILY_PUZZLES[dayOfYear % DAILY_PUZZLES.length];
};

// User-scoped localStorage key
const getStorageKey = (username: string | null): string => {
  const user = username || 'anonymous';
  return `emojiQuest_${user}`;
};

const getStoredState = (username: string | null): Partial<GameState> => {
  try {
    const key = getStorageKey(username);
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Check if it's from today
      if (parsed.date === new Date().toDateString()) {
        return parsed;
      }
    }
  } catch {
    // Ignore parsing errors
  }
  return {};
};

const saveState = (state: GameState, username: string | null) => {
  try {
    const key = getStorageKey(username);
    localStorage.setItem(key, JSON.stringify({
      ...state,
      date: new Date().toDateString(),
    }));
  } catch {
    // Ignore storage errors
  }
};

const getHighestTemperature = (guesses: GuessWithTemperature[]): TemperatureLevel | null => {
  if (guesses.length === 0) return null;

  const levels: TemperatureLevel[] = ['freezing', 'cold', 'warm', 'hot', 'correct'];
  let highestIndex = -1;

  for (const guess of guesses) {
    const index = levels.indexOf(guess.temperature);
    if (index > highestIndex) {
      highestIndex = index;
    }
  }

  return highestIndex >= 0 ? levels[highestIndex] : null;
};

export const useGameState = () => {
  const { username } = useUser();
  const todaysPuzzle = getTodaysPuzzle();

  const [gameState, setGameState] = useState<GameState>({
    currentPuzzle: todaysPuzzle,
    guesses: [],
    isComplete: false,
    isWon: false,
    streak: 0,
    totalSolved: 0,
    highestTemperature: null,
  });

  // Load user-specific state when username becomes available
  useEffect(() => {
    if (!username) return;
    const stored = getStoredState(username);
    setGameState(prev => ({
      ...prev,
      guesses: stored.guesses || [],
      isComplete: stored.isComplete || false,
      isWon: stored.isWon || false,
      streak: stored.streak || 0,
      totalSolved: stored.totalSolved || 0,
      highestTemperature: getHighestTemperature(stored.guesses || []),
    }));
  }, [username]);

  const submitGuess = useCallback((guess: string): TemperatureResult => {
    const normalizedGuess = guess.toLowerCase().trim();
    const proximityResult = calculateProximity(normalizedGuess, gameState.currentPuzzle.answer);
    const isCorrect = proximityResult.level === 'correct';

    const newGuess: GuessWithTemperature = {
      guess: normalizedGuess,
      temperature: proximityResult.level,
      score: proximityResult.score,
    };

    setGameState((prev) => {
      const newGuesses = [...prev.guesses, newGuess];
      const newState: GameState = {
        ...prev,
        guesses: newGuesses,
        isComplete: isCorrect || prev.guesses.length >= 4, // 5 max guesses
        isWon: isCorrect,
        streak: isCorrect ? prev.streak + 1 : prev.streak,
        totalSolved: isCorrect ? prev.totalSolved + 1 : prev.totalSolved,
        highestTemperature: getHighestTemperature(newGuesses),
      };
      saveState(newState, username);
      return newState;
    });

    return proximityResult;
  }, [gameState.currentPuzzle.answer, username]);

  // Synchronous guess recording - saves to localStorage BEFORE navigation
  const recordGuess = useCallback((
    guess: string,
    proximityResult: { level: TemperatureLevel; score: number }
  ): void => {
    const normalizedGuess = guess.toLowerCase().trim();
    const isCorrect = proximityResult.level === 'correct';
    const newGuess: GuessWithTemperature = {
      guess: normalizedGuess,
      temperature: proximityResult.level,
      score: proximityResult.score,
    };

    // Compute new state synchronously from current value
    const newGuesses = [...gameState.guesses, newGuess];
    const newState: GameState = {
      ...gameState,
      guesses: newGuesses,
      isComplete: isCorrect || gameState.guesses.length >= 4,
      isWon: isCorrect,
      streak: isCorrect ? gameState.streak + 1 : gameState.streak,
      totalSolved: isCorrect ? gameState.totalSolved + 1 : gameState.totalSolved,
      highestTemperature: getHighestTemperature(newGuesses),
    };

    // Write localStorage SYNCHRONOUSLY before any navigation
    saveState(newState, username);

    // Then update React state
    setGameState(newState);
  }, [gameState, username]);

  const resetGame = useCallback(() => {
    const newPuzzle = getTodaysPuzzle();
    const newState: GameState = {
      currentPuzzle: newPuzzle,
      guesses: [],
      isComplete: false,
      isWon: false,
      streak: gameState.isWon ? gameState.streak : 0, // Only keep streak if won
      totalSolved: gameState.totalSolved,
      highestTemperature: null,
    };
    setGameState(newState);
    saveState(newState, username);
  }, [gameState.streak, gameState.totalSolved, gameState.isWon, username]);

  const lastGuessTemperature: TemperatureLevel | null =
    gameState.guesses.length > 0
      ? gameState.guesses[gameState.guesses.length - 1].temperature
      : null;

  return {
    ...gameState,
    lastGuessTemperature,
    submitGuess,
    recordGuess,
    resetGame,
    maxGuesses: 5,
    remainingGuesses: 5 - gameState.guesses.length,
  };
};
