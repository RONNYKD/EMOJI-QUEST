import React, { useState, useRef, useCallback, useMemo, useEffect, Suspense } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import CinematicCamera from '@/components/animation/CinematicCamera';
import LoadedRevolver, { RevolverPhase } from '@/components/animation/LoadedRevolver';
import LoadedBullet from '@/components/animation/LoadedBullet';
import LoadedTarget from '@/components/animation/LoadedTarget';
import MuzzleFlashParticles from '@/components/animation/MuzzleFlashParticles';
import BulletTrailParticles from '@/components/animation/BulletTrailParticles';
import { calculateImpactPosition, impact2DTo3D, ProximityLevel } from '@/lib/impactPositionCalculator';
import { useSoundEffects } from '@/hooks/useSoundEffects';

// World positions
const GUN_POSITION: [number, number, number] = [-2, -0.3, 0];
const MUZZLE_POSITION: [number, number, number] = [-0.3, -0.25, 0];
const TARGET_POSITION: [number, number, number] = [6, 0.5, -2];

const ANIMATION_DURATION = 6.5;

interface AnimationNavState {
  proximityLevel: ProximityLevel;
  proximityScore: number;
  guess: string;
  isCorrect: boolean;
  puzzleId: string;
}

// Phase boundaries
type AnimationPhase = 'setup' | 'ignition' | 'chase' | 'approach' | 'impact' | 'reveal' | 'complete';

const PHASE_BOUNDARIES: Record<Exclude<AnimationPhase, 'complete'>, { start: number; end: number }> = {
  setup:    { start: 0.0, end: 0.8 },
  ignition: { start: 0.8, end: 1.3 },
  chase:    { start: 1.3, end: 2.5 },
  approach: { start: 2.5, end: 3.8 },
  impact:   { start: 3.8, end: 4.3 },
  reveal:   { start: 4.3, end: 6.5 },
};

function getPhase(elapsed: number): AnimationPhase {
  if (elapsed >= ANIMATION_DURATION) return 'complete';
  for (const [phase, bounds] of Object.entries(PHASE_BOUNDARIES)) {
    if (elapsed >= bounds.start && elapsed < bounds.end) {
      return phase as AnimationPhase;
    }
  }
  return 'setup';
}

function getRevolverPhase(phase: AnimationPhase): RevolverPhase {
  switch (phase) {
    case 'setup': return 'setup';
    case 'ignition': return 'ignition';
    case 'chase':
    case 'approach': return 'recoil';
    default: return 'idle';
  }
}

// Hit level display info
const HIT_LEVEL_INFO: Record<ProximityLevel, { label: string; color: string; icon: string }> = {
  correct:  { label: 'BULLSEYE!', color: '#FFD700', icon: '⭐' },
  hot:      { label: 'Blazing Hot!', color: '#FF4444', icon: '🔥' },
  warm:     { label: 'Getting Warmer!', color: '#FF8C00', icon: '☀️' },
  cold:     { label: 'Still Cold!', color: '#6CB4EE', icon: '🌬️' },
  freezing: { label: 'Ice Cold!', color: '#1E3A5F', icon: '❄️' },
};

// Master clock component inside Canvas
const AnimationClock: React.FC<{
  onTick: (elapsed: number, delta: number) => void;
  isRunning: boolean;
}> = ({ onTick, isRunning }) => {
  const elapsed = useRef(0);
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  useFrame((_, delta) => {
    if (!isRunning) return;
    const cappedDelta = Math.min(delta, 0.1);
    elapsed.current += cappedDelta;
    onTickRef.current(elapsed.current, cappedDelta);
  });
  return null;
};

// Simple desert environment (inline)
const DesertEnvironment: React.FC = () => {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]} receiveShadow>
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#C2B280" roughness={0.9} />
      </mesh>
      <mesh position={[20, 2, -20]}>
        <boxGeometry args={[12, 6, 4]} />
        <meshStandardMaterial color="#8B6914" roughness={1} />
      </mesh>
      <mesh position={[-15, 1.5, -25]}>
        <boxGeometry args={[8, 4, 3]} />
        <meshStandardMaterial color="#7A5C1F" roughness={1} />
      </mesh>
      <mesh position={[35, 3, -15]}>
        <boxGeometry args={[6, 8, 5]} />
        <meshStandardMaterial color="#9B7B2C" roughness={1} />
      </mesh>
    </>
  );
};

// Loading screen
const LoadingScreen: React.FC = () => (
  <div className="fixed inset-0 bg-[#2d1810] flex items-center justify-center">
    <div className="text-center">
      <div className="text-amber-400 text-2xl font-bold mb-4 animate-pulse">
        Loading...
      </div>
      <div className="w-48 h-1 bg-amber-900 rounded-full overflow-hidden">
        <div className="h-full bg-amber-400 rounded-full animate-[loading_1.5s_ease-in-out_infinite]"
          style={{ width: '60%' }} />
      </div>
    </div>
  </div>
);

const ShootingAnimation: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const navState = location.state as AnimationNavState | null;
  const { playGunshot, playTemperatureSound, playReload } = useSoundEffects();

  // Animation state
  const [elapsedTime, setElapsedTime] = useState(0);
  const [phase, setPhase] = useState<AnimationPhase>('setup');
  const [bulletActive, setBulletActive] = useState(false);
  const [bulletWorldPosition, setBulletWorldPosition] = useState<[number, number, number]>(MUZZLE_POSITION);
  const [bulletProgress, setBulletProgress] = useState(0);
  const [showMuzzleFlash, setShowMuzzleFlash] = useState(false);
  const [showImpact, setShowImpact] = useState(false);
  const [cameraShake, setCameraShake] = useState(0);
  const [progressPercent, setProgressPercent] = useState(0);
  const [showHitLevel, setShowHitLevel] = useState(false);
  const [isRunning, setIsRunning] = useState(true);

  // Sound trigger guard
  const firedSounds = useRef(new Set<string>());
  const cameraShakeRef = useRef(0);
  const navigatedRef = useRef(false);

  // Redirect if no state
  useEffect(() => {
    if (!navState && !navigatedRef.current) {
      navigatedRef.current = true;
      navigate('/play', { replace: true });
    }
  }, [navState, navigate]);

  // Pre-calculate impact data
  const impactData = useMemo(() => {
    if (!navState) return { position: [0, 0] as [number, number], isMiss: false, worldPos: TARGET_POSITION };
    const result = calculateImpactPosition(navState.proximityLevel, navState.proximityScore);
    const worldPos = impact2DTo3D(result.position, TARGET_POSITION);
    return { ...result, worldPos };
  }, [navState?.proximityLevel, navState?.proximityScore]);

  const bulletTargetPosition = useMemo<[number, number, number]>(() => {
    if (impactData.isMiss) {
      return [
        TARGET_POSITION[0] + 2,
        TARGET_POSITION[1] + impactData.position[1] * 2,
        TARGET_POSITION[2] + impactData.position[0] * 2,
      ];
    }
    return impactData.worldPos as [number, number, number];
  }, [impactData]);

  const handleComplete = useCallback(() => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    if (navState?.isCorrect) {
      navigate('/victory', { replace: true });
    } else {
      navigate('/play', { replace: true });
    }
  }, [navigate, navState?.isCorrect]);

  const handleTick = useCallback((elapsed: number, delta: number) => {
    setElapsedTime(elapsed);
    setProgressPercent(Math.min((elapsed / ANIMATION_DURATION) * 100, 100));

    const currentPhase = getPhase(elapsed);
    setPhase(currentPhase);

    // Phase-based triggers
    if (elapsed >= 0.8 && !firedSounds.current.has('gunshot')) {
      firedSounds.current.add('gunshot');
      playGunshot();
      setShowMuzzleFlash(true);
    }

    if (elapsed >= 1.0 && !firedSounds.current.has('bullet_launch')) {
      firedSounds.current.add('bullet_launch');
      setBulletActive(true);
    }

    if (elapsed >= 1.3) {
      setShowMuzzleFlash(false);
    }

    // Camera shake decay (use ref to avoid stale closure)
    if (cameraShakeRef.current > 0.001) {
      const newShake = cameraShakeRef.current * Math.exp(-5 * delta);
      cameraShakeRef.current = newShake;
      setCameraShake(newShake);
    }

    // Animation end
    if (elapsed >= ANIMATION_DURATION) {
      setIsRunning(false);
      handleComplete();
    }
  }, [playGunshot, handleComplete]);

  const handleBulletProgress = useCallback((t: number, worldPos: [number, number, number]) => {
    setBulletWorldPosition(worldPos);
    setBulletProgress(t);
  }, []);

  const handleImpact = useCallback(() => {
    setShowImpact(true);
    cameraShakeRef.current = 1.0;
    setCameraShake(1.0);
    setShowHitLevel(true);

    if (!firedSounds.current.has('impact') && navState) {
      firedSounds.current.add('impact');
      playTemperatureSound(navState.proximityLevel);
    }

    if (navState && !navState.isCorrect) {
      setTimeout(() => {
        if (!firedSounds.current.has('reload')) {
          firedSounds.current.add('reload');
          playReload();
        }
      }, 1000);
    }
  }, [navState, playTemperatureSound, playReload]);

  const handleSkip = useCallback(() => {
    setIsRunning(false);
    handleComplete();
  }, [handleComplete]);

  // Early return after all hooks
  if (!navState) {
    return null;
  }

  const hitInfo = HIT_LEVEL_INFO[navState.proximityLevel];

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden" style={{ background: '#2d1810' }}>
      <Suspense fallback={<LoadingScreen />}>
        <Canvas
          camera={{ position: [-1.5, 0.2, 2.5], fov: 55 }}
          style={{ background: '#2d1810' }}
          gl={{ alpha: false, antialias: true, powerPreference: 'high-performance' }}
          shadows
          frameloop="always"
          dpr={[1, 1.5]}
        >
          {/* Master Clock */}
          <AnimationClock onTick={handleTick} isRunning={isRunning} />

          {/* Camera System */}
          <CinematicCamera
            elapsedTime={elapsedTime}
            bulletPosition={bulletActive ? bulletWorldPosition : undefined}
            shakeIntensity={cameraShake}
          />

          {/* Lighting */}
          <ambientLight intensity={0.8} color="#FFF8E7" />
          <directionalLight
            position={[5, 10, 5]}
            intensity={2.5}
            color="#FFF5E6"
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          <directionalLight position={[-5, 3, 5]} intensity={1.2} color="#E6F0FF" />
          <directionalLight position={[0, 5, -5]} intensity={1.5} color="#FFE0B2" />
          <pointLight position={[0, 2, 4]} intensity={1.5} color="#FFF0D0" distance={15} />

          {/* Desert Environment */}
          <DesertEnvironment />

          {/* Revolver */}
          <LoadedRevolver
            position={GUN_POSITION}
            phase={getRevolverPhase(phase)}
            scale={0.5}
          />

          {/* Muzzle Flash */}
          <MuzzleFlashParticles
            position={MUZZLE_POSITION}
            isActive={showMuzzleFlash}
          />

          {/* Bullet */}
          <LoadedBullet
            startPosition={MUZZLE_POSITION}
            targetPosition={bulletTargetPosition}
            isActive={bulletActive}
            flightDuration={2.5}
            scale={0.5}
            onProgress={handleBulletProgress}
            onImpact={handleImpact}
          />

          {/* Bullet Trail */}
          <BulletTrailParticles
            bulletPosition={bulletWorldPosition}
            isActive={bulletActive}
            progress={bulletProgress}
          />

          {/* Target */}
          <LoadedTarget
            position={TARGET_POSITION}
            hitLevel={navState.proximityLevel}
            impactPosition={showImpact ? impactData.position : null}
            showImpact={showImpact}
            scale={1.0}
          />
        </Canvas>
      </Suspense>

      {/* Hit Level Indicator */}
      {showHitLevel && (
        <div
          className="fixed top-8 left-1/2 -translate-x-1/2 z-10 text-center animate-fade-in"
          style={{ pointerEvents: 'none' }}
        >
          <div className="text-5xl mb-2">{hitInfo.icon}</div>
          <div
            className="text-2xl font-bold tracking-wider"
            style={{
              color: hitInfo.color,
              textShadow: `0 0 20px ${hitInfo.color}, 0 0 40px ${hitInfo.color}40`,
            }}
          >
            {hitInfo.label}
          </div>
        </div>
      )}

      {/* Progress Bar */}
      <div className="fixed bottom-0 left-0 right-0 h-1 bg-amber-900/30 z-10">
        <div
          className="h-full transition-all duration-100 ease-linear"
          style={{
            width: `${progressPercent}%`,
            background: 'linear-gradient(90deg, #B8860B, #FFD700)',
          }}
        />
      </div>

      {/* Skip Button */}
      <button
        onClick={handleSkip}
        className="fixed bottom-6 right-6 z-10 px-4 py-2 text-sm rounded
          bg-black/20 text-white/50 hover:bg-black/40 hover:text-white/80
          transition-all duration-200 backdrop-blur-sm border border-white/10"
      >
        Skip →
      </button>
    </div>
  );
};

export default ShootingAnimation;
