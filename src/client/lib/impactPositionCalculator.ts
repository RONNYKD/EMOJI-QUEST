export type ProximityLevel = 'correct' | 'hot' | 'warm' | 'cold' | 'freezing';

export interface ImpactResult {
  position: [number, number];
  isMiss: boolean;
}

const RADIUS_RANGES: Record<ProximityLevel, { min: number; max: number }> = {
  correct:  { min: 0.00, max: 0.04 },
  hot:      { min: 0.08, max: 0.25 },
  warm:     { min: 0.25, max: 0.45 },
  cold:     { min: 0.45, max: 0.70 },
  freezing: { min: 0.80, max: 1.20 },
};

const randomRange = (min: number, max: number): number => {
  return Math.random() * (max - min) + min;
};

export const calculateImpactPosition = (
  level: ProximityLevel,
  score: number = 50
): ImpactResult => {
  const range = RADIUS_RANGES[level];
  if (!range) {
    return { position: [0, 0], isMiss: false };
  }

  const scoreFactor = 1 - Math.min(Math.max(score, 0), 100) / 100;
  const radius = range.min + scoreFactor * (range.max - range.min);
  const angle = Math.random() * Math.PI * 2;

  return {
    position: [Math.cos(angle) * radius, Math.sin(angle) * radius],
    isMiss: level === 'freezing',
  };
};

export const impact2DTo3D = (
  impact: [number, number],
  targetPosition: [number, number, number]
): [number, number, number] => {
  return [
    targetPosition[0],
    targetPosition[1] + impact[1],
    targetPosition[2] + impact[0],
  ];
};
