// Proximity calculation for Hot/Cold feedback system

export type TemperatureLevel = 'freezing' | 'cold' | 'warm' | 'hot' | 'correct';

export interface TemperatureResult {
  level: TemperatureLevel;
  score: number;
  message: string;
  icon: string;
}

const FREEZING_MESSAGES = [
  "Ice Cold, Partner!",
  "Way Off the Trail!",
  "Lost in the Tundra!",
  "Snowbound, Cowpoke!",
];

const COLD_MESSAGES = [
  "Still Cold, Cowpoke!",
  "Wrong Direction!",
  "Chilly Guess!",
  "Not Quite, Partner!",
];

const WARM_MESSAGES = [
  "Getting Warmer!",
  "On the Right Trail!",
  "Heating Up!",
  "Now We're Cooking!",
];

const HOT_MESSAGES = [
  "Blazing Hot!",
  "Almost There, Partner!",
  "Desert Heat!",
  "So Close!",
];

const CORRECT_MESSAGES = [
  "BULLSEYE!",
  "You Got It, Sharpshooter!",
  "Right on Target!",
  "Dead On, Partner!",
];

const getRandomMessage = (messages: string[]): string => {
  return messages[Math.floor(Math.random() * messages.length)];
};

// Common synonyms and related words mapping
const SYNONYMS: Record<string, string[]> = {
  'cowboy': ['rider', 'rancher', 'wrangler', 'horseman', 'cowpoke', 'buckaroo'],
  'sheriff': ['lawman', 'marshal', 'deputy', 'officer', 'cop', 'police'],
  'saloon': ['bar', 'tavern', 'pub', 'cantina', 'watering hole'],
  'gold rush': ['gold fever', 'mining boom', 'prospecting', 'gold mining'],
  'train robbery': ['heist', 'holdup', 'train heist', 'robbery'],
  'horse': ['steed', 'mare', 'stallion', 'mustang', 'pony'],
  'desert': ['badlands', 'wasteland', 'dunes', 'arid'],
  'outlaw': ['bandit', 'criminal', 'robber', 'desperado'],
  'gunslinger': ['shooter', 'gunfighter', 'pistolero'],
};

// Category mappings for conceptual similarity
const CATEGORIES: Record<string, string[]> = {
  western_people: ['cowboy', 'sheriff', 'outlaw', 'bandit', 'gunslinger', 'rancher', 'prospector', 'lawman'],
  western_places: ['saloon', 'desert', 'canyon', 'mesa', 'ranch', 'frontier', 'town', 'mine'],
  western_actions: ['robbery', 'heist', 'duel', 'shootout', 'gold rush', 'train robbery'],
  western_items: ['horse', 'gun', 'lasso', 'badge', 'gold', 'wagon', 'cactus'],
  emotions: ['happy', 'sad', 'angry', 'scared', 'excited', 'love'],
  nature: ['sun', 'moon', 'star', 'mountain', 'river', 'tree'],
};

// Levenshtein distance for string similarity
const levenshteinDistance = (a: string, b: string): number => {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
};

// Calculate word overlap score
const wordOverlapScore = (guess: string, answer: string): number => {
  const guessWords = guess.toLowerCase().split(/\s+/);
  const answerWords = answer.toLowerCase().split(/\s+/);
  
  let matches = 0;
  for (const gWord of guessWords) {
    for (const aWord of answerWords) {
      if (gWord === aWord) {
        matches += 30;
      } else if (aWord.includes(gWord) || gWord.includes(aWord)) {
        matches += 20;
      } else if (gWord.length > 3 && aWord.length > 3) {
        // Check for similar words (typos, close spellings)
        const distance = levenshteinDistance(gWord, aWord);
        if (distance <= 2) {
          matches += 25 - (distance * 5);
        }
      }
    }
  }
  
  return Math.min(matches, 50);
};

// Check for synonym matches
const synonymScore = (guess: string, answer: string): number => {
  const guessLower = guess.toLowerCase();
  const answerLower = answer.toLowerCase();
  
  // Check if guess is a synonym of the answer
  for (const [word, synonyms] of Object.entries(SYNONYMS)) {
    const allForms = [word, ...synonyms];
    const guessInGroup = allForms.some(s => guessLower.includes(s));
    const answerInGroup = allForms.some(s => answerLower.includes(s));
    
    if (guessInGroup && answerInGroup) {
      return 35;
    }
  }
  
  return 0;
};

// Check for category similarity
const categoryScore = (guess: string, answer: string): number => {
  const guessLower = guess.toLowerCase();
  const answerLower = answer.toLowerCase();
  
  for (const [_, words] of Object.entries(CATEGORIES)) {
    const guessInCategory = words.some(w => guessLower.includes(w));
    const answerInCategory = words.some(w => answerLower.includes(w));
    
    if (guessInCategory && answerInCategory) {
      return 20;
    }
  }
  
  return 0;
};

// Length similarity score
const lengthScore = (guess: string, answer: string): number => {
  const guessLen = guess.length;
  const answerLen = answer.length;
  const diff = Math.abs(guessLen - answerLen);
  
  if (diff === 0) return 10;
  if (diff <= 3) return 7;
  if (diff <= 6) return 4;
  return 0;
};

// Check phonetic similarity (simplified)
const phoneticScore = (guess: string, answer: string): number => {
  const guessFirst = guess.toLowerCase().charAt(0);
  const answerFirst = answer.toLowerCase().charAt(0);
  
  let score = 0;
  
  // Same first letter
  if (guessFirst === answerFirst) {
    score += 5;
  }
  
  // Same ending
  const guessEnd = guess.toLowerCase().slice(-3);
  const answerEnd = answer.toLowerCase().slice(-3);
  if (guessEnd === answerEnd) {
    score += 5;
  }
  
  return score;
};

export const calculateProximity = (guess: string, answer: string): TemperatureResult => {
  const normalizedGuess = guess.toLowerCase().trim();
  const normalizedAnswer = answer.toLowerCase().trim();
  
  // Exact match
  if (normalizedGuess === normalizedAnswer) {
    return {
      level: 'correct',
      score: 100,
      message: getRandomMessage(CORRECT_MESSAGES),
      icon: '⭐',
    };
  }
  
  // Calculate cumulative score
  let totalScore = 0;
  
  totalScore += wordOverlapScore(normalizedGuess, normalizedAnswer);
  totalScore += synonymScore(normalizedGuess, normalizedAnswer);
  totalScore += categoryScore(normalizedGuess, normalizedAnswer);
  totalScore += lengthScore(normalizedGuess, normalizedAnswer);
  totalScore += phoneticScore(normalizedGuess, normalizedAnswer);
  
  // Normalize score to 0-80 range (100 reserved for correct)
  totalScore = Math.min(totalScore, 80);
  
  // Determine temperature level
  if (totalScore >= 61) {
    return {
      level: 'hot',
      score: totalScore,
      message: getRandomMessage(HOT_MESSAGES),
      icon: '🔥',
    };
  } else if (totalScore >= 41) {
    return {
      level: 'warm',
      score: totalScore,
      message: getRandomMessage(WARM_MESSAGES),
      icon: '☀️',
    };
  } else if (totalScore >= 21) {
    return {
      level: 'cold',
      score: totalScore,
      message: getRandomMessage(COLD_MESSAGES),
      icon: '🌬️',
    };
  } else {
    return {
      level: 'freezing',
      score: totalScore,
      message: getRandomMessage(FREEZING_MESSAGES),
      icon: '❄️',
    };
  }
};

export const getTemperatureIndex = (level: TemperatureLevel): number => {
  switch (level) {
    case 'freezing': return 0;
    case 'cold': return 1;
    case 'warm': return 2;
    case 'hot': return 3;
    case 'correct': return 4;
  }
};
