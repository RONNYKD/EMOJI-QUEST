import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { calculateImpactPosition, ProximityLevel } from '@/lib/impactPositionCalculator';

// ── Types ──────────────────────────────────────────────────────────
interface AnimationNavState {
  proximityLevel: ProximityLevel;
  proximityScore: number;
  guess: string;
  isCorrect: boolean;
  puzzleId: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  type: 'spark' | 'smoke' | 'dust' | 'impact';
}

// ── Constants ──────────────────────────────────────────────────────
const ANIMATION_DURATION = 4.0;
const PHASE_READY_END = 0.5;
const PHASE_FIRE_END = 0.9;
const PHASE_FLIGHT_END = 2.0;
const PHASE_IMPACT_END = 2.5;

const PROXIMITY_COLORS: Record<ProximityLevel, string> = {
  correct: '#FFD700',
  hot: '#FF4444',
  warm: '#FF8C00',
  cold: '#6CB4EE',
  freezing: '#1E3A5F',
};

const HIT_LABELS: Record<ProximityLevel, string> = {
  correct: 'BULLSEYE!',
  hot: 'HOT!',
  warm: 'WARM',
  cold: 'COLD',
  freezing: 'MISS!',
};

// ── Easing Functions ───────────────────────────────────────────────
const easeOutElastic = (t: number): number => {
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -10 * t) * Math.sin((t - 0.1) * 5 * Math.PI) + 1;
};

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
const easeInQuad = (t: number): number => t * t;
const easeOutQuad = (t: number): number => 1 - (1 - t) * (1 - t);

// ── Drawing Functions ──────────────────────────────────────────────

function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  skyGrad.addColorStop(0, '#1a0a04');
  skyGrad.addColorStop(0.3, '#4a1a08');
  skyGrad.addColorStop(0.6, '#8B4513');
  skyGrad.addColorStop(0.85, '#CD853F');
  skyGrad.addColorStop(1, '#FF8C42');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h * 0.65);

  // Sun glow
  const sunX = w * 0.75;
  const sunY = h * 0.25;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, h * 0.3);
  sunGrad.addColorStop(0, 'rgba(255, 200, 100, 0.4)');
  sunGrad.addColorStop(0.5, 'rgba(255, 140, 66, 0.1)');
  sunGrad.addColorStop(1, 'rgba(255, 140, 66, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, w, h);

  // Mesa silhouettes
  ctx.fillStyle = '#3D2314';
  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.65);
  ctx.lineTo(w * 0.15, h * 0.42);
  ctx.lineTo(w * 0.22, h * 0.4);
  ctx.lineTo(w * 0.28, h * 0.42);
  ctx.lineTo(w * 0.32, h * 0.65);
  ctx.fill();

  ctx.fillStyle = '#2D1810';
  ctx.beginPath();
  ctx.moveTo(w * 0.55, h * 0.65);
  ctx.lineTo(w * 0.6, h * 0.45);
  ctx.lineTo(w * 0.65, h * 0.43);
  ctx.lineTo(w * 0.72, h * 0.44);
  ctx.lineTo(w * 0.75, h * 0.65);
  ctx.fill();

  // Ground
  const groundGrad = ctx.createLinearGradient(0, h * 0.65, 0, h);
  groundGrad.addColorStop(0, '#C2A36E');
  groundGrad.addColorStop(0.3, '#A8895A');
  groundGrad.addColorStop(1, '#8B7044');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, h * 0.65, w, h * 0.35);

  // Ground texture lines
  ctx.strokeStyle = 'rgba(139, 112, 68, 0.3)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const y = h * 0.68 + i * (h * 0.04);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y + Math.sin(i * 2) * 3);
    ctx.stroke();
  }
}

function drawRevolver(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  recoilX: number,
  recoilY: number,
  recoilAngle: number
) {
  ctx.save();
  ctx.translate(cx + recoilX, cy + recoilY);
  ctx.rotate(recoilAngle);
  ctx.scale(scale, scale);

  // Gun body (barrel + frame)
  ctx.fillStyle = '#2A2A2A';
  ctx.strokeStyle = '#444444';
  ctx.lineWidth = 2;

  // Barrel
  ctx.beginPath();
  ctx.roundRect(-10, -8, 120, 16, 3);
  ctx.fill();
  ctx.stroke();

  // Barrel highlight
  ctx.fillStyle = '#3A3A3A';
  ctx.fillRect(0, -6, 110, 4);

  // Frame / body
  ctx.fillStyle = '#2A2A2A';
  ctx.beginPath();
  ctx.roundRect(-30, -12, 50, 28, 4);
  ctx.fill();
  ctx.stroke();

  // Cylinder
  ctx.fillStyle = '#333333';
  ctx.beginPath();
  ctx.arc(10, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#555555';
  ctx.stroke();

  // Cylinder chambers
  ctx.fillStyle = '#1A1A1A';
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(10 + Math.cos(angle) * 8, Math.sin(angle) * 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Trigger guard
  ctx.strokeStyle = '#2A2A2A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-10, 20, 10, -Math.PI * 0.3, Math.PI * 1.3);
  ctx.stroke();

  // Grip
  ctx.fillStyle = '#5C3D2E';
  ctx.beginPath();
  ctx.moveTo(-25, 14);
  ctx.lineTo(-35, 45);
  ctx.lineTo(-20, 48);
  ctx.lineTo(-10, 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4A2E1E';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Grip lines
  ctx.strokeStyle = '#4A2E1E';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const y = 20 + i * 7;
    ctx.beginPath();
    ctx.moveTo(-32 + i * 2, y);
    ctx.lineTo(-14 - i, y + 2);
    ctx.stroke();
  }

  // Hammer
  ctx.fillStyle = '#333333';
  ctx.beginPath();
  ctx.roundRect(-20, -18, 12, 8, 2);
  ctx.fill();

  // Muzzle opening
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.ellipse(110, 0, 4, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMuzzleFlash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  scale: number
) {
  if (progress > 1) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const alpha = 1 - progress;
  const flashSize = 30 + progress * 40;

  // Core flash
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, flashSize);
  grad.addColorStop(0, `rgba(255, 255, 220, ${alpha})`);
  grad.addColorStop(0.3, `rgba(255, 200, 50, ${alpha * 0.8})`);
  grad.addColorStop(0.6, `rgba(255, 120, 0, ${alpha * 0.4})`);
  grad.addColorStop(1, `rgba(255, 80, 0, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(-flashSize, -flashSize, flashSize * 2, flashSize * 2);

  // Flash cone (directional)
  ctx.fillStyle = `rgba(255, 200, 100, ${alpha * 0.6})`;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(flashSize * 1.5, -3);
  ctx.lineTo(flashSize * 1.5, 3);
  ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawBullet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Bullet glow
  const glowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
  glowGrad.addColorStop(0, 'rgba(255, 180, 50, 0.6)');
  glowGrad.addColorStop(0.5, 'rgba(255, 120, 0, 0.2)');
  glowGrad.addColorStop(1, 'rgba(255, 80, 0, 0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(-20, -20, 40, 40);

  // Bullet body
  ctx.fillStyle = '#B8860B';
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Highlight
  ctx.fillStyle = '#DAA520';
  ctx.beginPath();
  ctx.ellipse(-1, -1, 3, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBulletTrail(
  ctx: CanvasRenderingContext2D,
  trail: Array<{ x: number; y: number }>,
  progress: number
) {
  if (trail.length < 2) return;

  for (let i = 1; i < trail.length; i++) {
    const alpha = (i / trail.length) * (1 - progress * 0.3) * 0.7;
    const width = (i / trail.length) * 3;

    ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }

  // Trail glow
  if (trail.length > 0) {
    const last = trail[trail.length - 1];
    const glowGrad = ctx.createRadialGradient(last.x, last.y, 0, last.x, last.y, 15);
    glowGrad.addColorStop(0, `rgba(255, 200, 50, ${0.3 * (1 - progress)})`);
    glowGrad.addColorStop(1, 'rgba(255, 200, 50, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(last.x - 15, last.y - 15, 30, 30);
  }
}

function drawTarget(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  swayAngle: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(swayAngle);

  const rings = [
    { r: 1.0, color: '#F5F5DC' },
    { r: 0.85, color: '#CC0000' },
    { r: 0.7, color: '#F5F5DC' },
    { r: 0.55, color: '#CC0000' },
    { r: 0.4, color: '#F5F5DC' },
    { r: 0.25, color: '#CC0000' },
    { r: 0.12, color: '#FFD700' },
  ];

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  ctx.beginPath();
  ctx.ellipse(4, 4, radius, radius, 0, 0, Math.PI * 2);
  ctx.fill();

  // Target stand
  ctx.fillStyle = '#5C3D2E';
  ctx.fillRect(-4, radius, 8, radius * 0.6);

  // Rings
  for (const ring of rings) {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(0, 0, radius * ring.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Border
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawImpact(
  ctx: CanvasRenderingContext2D,
  targetCx: number,
  targetCy: number,
  targetRadius: number,
  impactPos: [number, number],
  color: string,
  progress: number,
  isMiss: boolean
) {
  if (progress <= 0) return;

  const impactX = targetCx + impactPos[0] * targetRadius;
  const impactY = targetCy + impactPos[1] * targetRadius;

  if (!isMiss) {
    // Impact hole
    const holeSize = Math.min(progress * 8, 8);
    ctx.fillStyle = '#1A1008';
    ctx.beginPath();
    ctx.arc(impactX, impactY, holeSize, 0, Math.PI * 2);
    ctx.fill();

    // Crack lines from impact
    ctx.strokeStyle = 'rgba(26, 16, 8, 0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.3;
      const len = holeSize * 2 * progress;
      ctx.beginPath();
      ctx.moveTo(impactX, impactY);
      ctx.lineTo(impactX + Math.cos(angle) * len, impactY + Math.sin(angle) * len);
      ctx.stroke();
    }
  }

  // Ring glow
  const glowSize = targetRadius * 1.2 * Math.min(progress * 2, 1);
  const glowAlpha = Math.min(progress * 2, 1) * 0.5;
  const glowGrad = ctx.createRadialGradient(
    targetCx, targetCy, targetRadius * 0.5,
    targetCx, targetCy, glowSize
  );
  glowGrad.addColorStop(0, `${color}00`);
  glowGrad.addColorStop(0.5, color + Math.floor(glowAlpha * 255).toString(16).padStart(2, '0'));
  glowGrad.addColorStop(1, `${color}00`);
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(targetCx, targetCy, glowSize, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  for (const p of particles) {
    if (p.life <= 0) continue;
    const lifeRatio = p.life / p.maxLife;

    ctx.save();
    ctx.globalAlpha = lifeRatio * p.alpha;

    if (p.type === 'spark') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * lifeRatio, 0, Math.PI * 2);
      ctx.fill();
      // Spark glow
      ctx.globalAlpha = lifeRatio * p.alpha * 0.3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * lifeRatio * 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'smoke') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      const smokeSize = p.size * (2 - lifeRatio);
      ctx.arc(p.x, p.y, smokeSize, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'dust') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'impact') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * lifeRatio, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// ── Particle Emitters ──────────────────────────────────────────────

function emitMuzzleSparks(x: number, y: number): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < 16; i++) {
    const angle = (Math.random() - 0.3) * Math.PI * 0.8;
    const speed = 150 + Math.random() * 300;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 50,
      life: 0.3 + Math.random() * 0.2,
      maxLife: 0.3 + Math.random() * 0.2,
      size: 2 + Math.random() * 3,
      color: Math.random() > 0.5 ? '#FFD700' : '#FF8C00',
      alpha: 1,
      type: 'spark',
    });
  }
  // Smoke puffs
  for (let i = 0; i < 6; i++) {
    particles.push({
      x: x + Math.random() * 20,
      y: y + (Math.random() - 0.5) * 10,
      vx: 20 + Math.random() * 40,
      vy: -30 - Math.random() * 40,
      life: 0.5 + Math.random() * 0.3,
      maxLife: 0.5 + Math.random() * 0.3,
      size: 5 + Math.random() * 8,
      color: 'rgba(180, 160, 130, 0.4)',
      alpha: 0.5,
      type: 'smoke',
    });
  }
  return particles;
}

function emitImpactParticles(x: number, y: number, color: string): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < 12; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 200;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.3 + Math.random() * 0.3,
      maxLife: 0.3 + Math.random() * 0.3,
      size: 2 + Math.random() * 4,
      color,
      alpha: 1,
      type: 'impact',
    });
  }
  // Wood chips / debris
  for (let i = 0; i < 8; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 100;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.4 + Math.random() * 0.3,
      size: 1 + Math.random() * 2,
      color: '#8B7044',
      alpha: 0.8,
      type: 'spark',
    });
  }
  return particles;
}

// ── Main Component ─────────────────────────────────────────────────

const ShootingAnimation2D: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { playGunshot, playReload, playTemperatureSound } = useSoundEffects();

  const navState = location.state as AnimationNavState | null;
  const [showHitLevel, setShowHitLevel] = useState(false);
  const [hitLabel, setHitLabel] = useState('');
  const [hitColor, setHitColor] = useState('');
  const [animationComplete, setAnimationComplete] = useState(false);

  const handleComplete = useCallback(() => {
    if (!navState) return;
    if (navState.isCorrect) {
      navigate('/victory', { replace: true });
    } else {
      navigate('/play', { replace: true });
    }
  }, [navState, navigate]);

  // Redirect if no nav state
  useEffect(() => {
    if (!navState) {
      navigate('/play', { replace: true });
    }
  }, [navState, navigate]);

  // Auto-complete after animation duration
  useEffect(() => {
    if (animationComplete) {
      const timer = setTimeout(handleComplete, 200);
      return () => clearTimeout(timer);
    }
  }, [animationComplete, handleComplete]);

  // Main animation loop
  useEffect(() => {
    if (!navState) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Compute impact position
    const impactResult = calculateImpactPosition(navState.proximityLevel, navState.proximityScore);
    const impactPos = impactResult.position;
    const isMiss = impactResult.isMiss;
    const proximityColor = PROXIMITY_COLORS[navState.proximityLevel];

    // State
    let startTime = performance.now();
    let particles: Particle[] = [];
    const bulletTrail: Array<{ x: number; y: number }> = [];
    let hasFired = false;
    let hasImpacted = false;
    let hasPlayedTemp = false;
    let hasPlayedReload = false;
    let shakeIntensity = 0;
    let animFrameId: number;

    // Responsive sizing
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const w = () => canvas.clientWidth;
    const h = () => canvas.clientHeight;

    // Layout positions (responsive)
    const gunX = () => w() * 0.12;
    const gunY = () => h() * 0.52;
    const muzzleX = () => w() * 0.22;
    const muzzleY = () => h() * 0.52;
    const targetX = () => w() * 0.82;
    const targetY = () => h() * 0.48;
    const targetRadius = () => Math.min(w(), h()) * 0.12;

    const animate = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const dt = 1 / 60; // Fixed timestep for particles

      // Clear
      ctx.save();
      ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);

      // Screen shake
      if (shakeIntensity > 0.01) {
        const sx = Math.sin(now * 0.03) * Math.cos(now * 0.042) * shakeIntensity * 8;
        const sy = Math.sin(now * 0.042) * Math.cos(now * 0.036) * shakeIntensity * 8;
        ctx.translate(sx, sy);
        shakeIntensity *= 0.92;
      }

      // ── BACKGROUND ──
      drawBackground(ctx, w(), h());

      // Target sway
      const targetSway = Math.sin(elapsed * 1.5) * 0.02;

      // ── PHASES ──
      let revolverRecoilX = 0;
      let revolverRecoilY = 0;
      let revolverAngle = 0;
      let bulletX = muzzleX();
      let bulletY = muzzleY();
      let showBullet = false;
      let showFlash = false;
      let flashProgress = 0;
      let impactProgress = 0;
      let revolverSlideIn = 1;

      // READY PHASE (0 - 0.5s)
      if (elapsed < PHASE_READY_END) {
        const t = elapsed / PHASE_READY_END;
        revolverSlideIn = easeOutCubic(t);
        // Subtle breathing
        revolverRecoilY = Math.sin(elapsed * 4) * 2;
      }
      // FIRE PHASE (0.5 - 0.9s)
      else if (elapsed < PHASE_FIRE_END) {
        const t = (elapsed - PHASE_READY_END) / (PHASE_FIRE_END - PHASE_READY_END);

        // Trigger sounds
        if (!hasFired) {
          hasFired = true;
          playGunshot();
          particles = particles.concat(emitMuzzleSparks(muzzleX(), muzzleY()));
        }

        // Recoil
        const recoilT = easeOutElastic(t);
        revolverRecoilX = -25 * (1 - recoilT);
        revolverRecoilY = -8 * (1 - recoilT);
        revolverAngle = -0.08 * (1 - recoilT);

        showFlash = true;
        flashProgress = t;
        showBullet = t > 0.2;

        if (showBullet) {
          const bulletT = (t - 0.2) / 0.8;
          bulletX = muzzleX() + (targetX() - muzzleX()) * bulletT * 0.15;
          bulletY = muzzleY() + (targetY() - muzzleY()) * bulletT * 0.15;
          bulletTrail.push({ x: bulletX, y: bulletY });
        }
      }
      // FLIGHT PHASE (0.9 - 2.0s)
      else if (elapsed < PHASE_FLIGHT_END) {
        const t = (elapsed - PHASE_FIRE_END) / (PHASE_FLIGHT_END - PHASE_FIRE_END);
        const eased = t < 0.5 ? easeInQuad(t * 2) * 0.5 : 0.5 + easeOutCubic((t - 0.5) * 2) * 0.5;

        // Settling recoil
        const settleT = Math.min(t * 3, 1);
        revolverRecoilX = -3 * Math.sin(elapsed * 12) * Math.exp(-settleT * 4);
        revolverRecoilY = -2 * Math.cos(elapsed * 10) * Math.exp(-settleT * 4);

        showBullet = true;
        const startFraction = 0.15;
        bulletX = muzzleX() + (targetX() - muzzleX()) * (startFraction + (1 - startFraction) * eased);
        // Add wobble
        const wobble = Math.sin(eased * Math.PI * 6) * 3 * (1 - eased);
        bulletY = muzzleY() + (targetY() - muzzleY()) * eased + wobble;

        if (bulletTrail.length > 30) bulletTrail.shift();
        bulletTrail.push({ x: bulletX, y: bulletY });
      }
      // IMPACT PHASE (2.0 - 2.5s)
      else if (elapsed < PHASE_IMPACT_END) {
        const t = (elapsed - PHASE_FLIGHT_END) / (PHASE_IMPACT_END - PHASE_FLIGHT_END);
        impactProgress = easeOutQuad(t);

        if (!hasImpacted) {
          hasImpacted = true;
          shakeIntensity = 1.0;
          const ix = targetX() + impactPos[0] * targetRadius();
          const iy = targetY() + impactPos[1] * targetRadius();
          particles = particles.concat(emitImpactParticles(ix, iy, proximityColor));
        }

        if (!hasPlayedTemp) {
          hasPlayedTemp = true;
          playTemperatureSound(navState.proximityLevel);
          setShowHitLevel(true);
          setHitLabel(HIT_LABELS[navState.proximityLevel]);
          setHitColor(proximityColor);
        }
      }
      // RESULT PHASE (2.5 - 4.0s)
      else if (elapsed < ANIMATION_DURATION) {
        impactProgress = 1;

        if (!hasPlayedReload && !navState.isCorrect && elapsed > 3.0) {
          hasPlayedReload = true;
          playReload();
        }
      }
      // Animation complete
      else {
        setAnimationComplete(true);
      }

      // ── DRAW TARGET ──
      drawTarget(ctx, targetX(), targetY(), targetRadius(), targetSway);

      // ── DRAW IMPACT ──
      if (impactProgress > 0) {
        drawImpact(ctx, targetX(), targetY(), targetRadius(), impactPos, proximityColor, impactProgress, isMiss);
      }

      // ── DRAW BULLET TRAIL ──
      if (bulletTrail.length > 0 && elapsed < PHASE_IMPACT_END) {
        const flightProgress = elapsed < PHASE_FLIGHT_END
          ? (elapsed - PHASE_FIRE_END) / (PHASE_FLIGHT_END - PHASE_FIRE_END)
          : 1;
        drawBulletTrail(ctx, bulletTrail, flightProgress);
      }

      // ── DRAW BULLET ──
      if (showBullet && elapsed < PHASE_FLIGHT_END) {
        drawBullet(ctx, bulletX, bulletY, 1);
      }

      // ── DRAW REVOLVER ──
      const gunSlideOffset = (1 - revolverSlideIn) * -w() * 0.2;
      drawRevolver(
        ctx,
        gunX() + gunSlideOffset,
        gunY(),
        Math.min(w(), h()) * 0.003,
        revolverRecoilX,
        revolverRecoilY,
        revolverAngle
      );

      // ── DRAW MUZZLE FLASH ──
      if (showFlash) {
        drawMuzzleFlash(ctx, muzzleX() + gunSlideOffset, muzzleY(), flashProgress, 1);
      }

      // ── DRAW PARTICLES ──
      // Update particles
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 200 * dt; // gravity
        p.life -= dt;
      }
      particles = particles.filter(p => p.life > 0);
      drawParticles(ctx, particles);

      // ── PROGRESS BAR ──
      const progressFrac = Math.min(elapsed / ANIMATION_DURATION, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(0, h() - 4, w(), 4);
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(0, h() - 4, w() * progressFrac, 4);

      ctx.restore();

      if (elapsed < ANIMATION_DURATION + 0.5) {
        animFrameId = requestAnimationFrame(animate);
      }
    };

    animFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [navState, playGunshot, playReload, playTemperatureSound, handleComplete, navigate]);

  if (!navState) return null;

  return (
    <div className="fixed inset-0 bg-[#2d1810] overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ display: 'block' }}
      />

      {/* Hit Level Display */}
      {showHitLevel && (
        <div className="absolute top-8 left-0 right-0 flex justify-center animate-bounce">
          <div
            className="px-8 py-3 rounded-lg font-bold text-2xl shadow-2xl"
            style={{
              backgroundColor: `${hitColor}22`,
              color: hitColor,
              border: `3px solid ${hitColor}`,
              textShadow: `0 0 20px ${hitColor}, 0 0 40px ${hitColor}`,
              animation: 'fadeInScale 0.3s ease-out forwards',
            }}
          >
            {hitLabel}
          </div>
        </div>
      )}

      {/* Skip Button */}
      <button
        onClick={handleComplete}
        className="absolute bottom-8 right-6 px-4 py-2 text-sm
          bg-black/30 text-white/60 hover:text-white/90 hover:bg-black/50
          rounded-md transition-all duration-200 backdrop-blur-sm
          border border-white/10"
      >
        Skip →
      </button>

      <style>{`
        @keyframes fadeInScale {
          from {
            opacity: 0;
            transform: scale(0.5);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </div>
  );
};

export default ShootingAnimation2D;
