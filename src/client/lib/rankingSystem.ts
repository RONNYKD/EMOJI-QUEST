import { TemperatureLevel } from './proximityCalculator';

export interface MockPlayer {
  name: string;
  guessCount: number;
  highestTemp: TemperatureLevel;
  score: number;
  solved: boolean;
}

export interface RankingResult {
  rank: number;
  totalPlayers: number;
  percentile: number;
  playersAhead: MockPlayer[];
  playersBehind: MockPlayer[];
}

// Western-themed name parts for mock players
const FIRST_NAMES = [
  'Dusty', 'Golden', 'Silver', 'Cactus', 'Desert', 'Mesa', 'Sunset', 'Prairie',
  'Canyon', 'Sage', 'Tumbleweed', 'Copper', 'Rattlesnake', 'Lone', 'Wild', 'Iron'
];

const LAST_NAMES = [
  'Pete', 'Sally', 'Jack', 'Rose', 'Duke', 'Mae', 'Buck', 'Belle',
  'Slim', 'Tex', 'Rio', 'Dusty', 'Scout', 'Marshal', 'Kid', 'Annie'
];

// Generate consistent mock players based on puzzle ID
export const generateMockPlayers = (puzzleId: string, count: number = 1847): MockPlayer[] => {
  const players: MockPlayer[] = [];
  const seed = puzzleId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  // Simple seeded random generator
  const seededRandom = (i: number) => {
    const x = Math.sin(seed + i) * 10000;
    return x - Math.floor(x);
  };

  for (let i = 0; i < count; i++) {
    const r = seededRandom(i);
    const firstName = FIRST_NAMES[Math.floor(seededRandom(i * 2) * FIRST_NAMES.length)];
    const lastName = LAST_NAMES[Math.floor(seededRandom(i * 3) * LAST_NAMES.length)];
    
    // Distribution: 30% solve, rest don't
    const solved = r < 0.3;
    const guessCount = solved 
      ? Math.ceil(seededRandom(i * 4) * 5) // 1-5 guesses
      : 5; // Used all guesses
    
    // Temperature distribution for non-solvers
    const tempLevels: TemperatureLevel[] = ['freezing', 'cold', 'warm', 'hot', 'correct'];
    const highestTemp: TemperatureLevel = solved 
      ? 'correct'
      : tempLevels[Math.floor(seededRandom(i * 5) * 4)]; // 0-3 for non-solvers
    
    const score = calculateScore(solved, guessCount, highestTemp);
    
    players.push({
      name: `${firstName}${lastName}`,
      guessCount,
      highestTemp,
      score,
      solved,
    });
  }

  // Sort by score descending
  return players.sort((a, b) => b.score - a.score);
};

// Calculate player score based on performance
export const calculateScore = (
  solved: boolean, 
  guessCount: number, 
  highestTemp: TemperatureLevel
): number => {
  let score = 0;
  
  if (solved) {
    // Base score for solving: 100 - (guesses - 1) * 15
    score = Math.max(100 - (guessCount - 1) * 15, 40);
  } else {
    // Points based on highest temperature reached
    const tempPoints: Record<TemperatureLevel, number> = {
      freezing: 5,
      cold: 10,
      warm: 20,
      hot: 30,
      correct: 100,
    };
    score = tempPoints[highestTemp];
  }
  
  return score;
};

// Calculate player's ranking among mock players
export const calculateRanking = (
  playerScore: number,
  solved: boolean,
  guessCount: number,
  highestTemp: TemperatureLevel,
  puzzleId: string
): RankingResult => {
  const mockPlayers = generateMockPlayers(puzzleId);
  
  // Find position where player would rank
  let rank = 1;
  for (const player of mockPlayers) {
    if (player.score > playerScore) {
      rank++;
    } else {
      break;
    }
  }

  const totalPlayers = mockPlayers.length + 1; // Include current player
  const percentile = ((totalPlayers - rank) / totalPlayers) * 100;

  // Get nearby players for display
  const playersAhead = mockPlayers
    .filter(p => p.score > playerScore)
    .slice(-3)
    .reverse();
    
  const playersBehind = mockPlayers
    .filter(p => p.score <= playerScore)
    .slice(0, 3);

  return {
    rank,
    totalPlayers,
    percentile,
    playersAhead,
    playersBehind,
  };
};

// Get temperature icon for display
export const getTemperatureIcon = (level: TemperatureLevel): string => {
  const icons: Record<TemperatureLevel, string> = {
    freezing: '🥶',
    cold: '❄️',
    warm: '🌡️',
    hot: '🔥',
    correct: '🎯',
  };
  return icons[level];
};

// Get temperature color class
export const getTemperatureColor = (level: TemperatureLevel): string => {
  const colors: Record<TemperatureLevel, string> = {
    freezing: 'text-sky-400',
    cold: 'text-sky-300',
    warm: 'text-sunset-orange',
    hot: 'text-desert-rock',
    correct: 'text-sunset-golden',
  };
  return colors[level];
};
