import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Trail, PerspectiveCamera, MeshDistortMaterial } from '@react-three/drei';
import { CatmullRomCurve3, Vector3 } from 'three';
import { dampE, dampC } from 'three/src/math/MathUtils';
import * as THREE from 'three';
import { WesternRevolver } from './3d/WesternRevolver';
import { BullseyeTarget } from './3d/BullseyeTarget';
import { TemperatureLevel } from '@/lib/proximityCalculator';
import { useSoundEffects } from '@/hooks/useSoundEffects';

type CameraState = 'IDLE' | 'CINEMATIC';
type CinematicPhase = 'PREPARATION' | 'FLIGHT' | 'BULLET_TIME' | 'IMPACT' | 'RECOVERY';

interface PersistentWorldProps {
  cameraState: CameraState;
  isAnimating: boolean;
  proximityScore: number;
  hitLevel: TemperatureLevel | null;
  onAnimationComplete: () => void;
}

// Coordinate mapping logic based on proximity score
const getImpactCoordinates = (score: number) => {
  const targetX = 4; // Face of the target
  if (score >= 100) return { x: targetX, y: 0, z: 0 }; // Bullseye
  if (score >= 60) return { x: targetX, y: (Math.random() - 0.5) * 0.4, z: (Math.random() - 0.5) * 0.4 }; // Hot (Inner)
  if (score >= 30) return { x: targetX, y: (Math.random() - 0.5) * 1.0, z: (Math.random() - 0.5) * 1.0 }; // Warm (Middle)
  if (score >= 10) return { x: targetX, y: (Math.random() - 0.5) * 1.8, z: (Math.random() - 0.5) * 1.8 }; // Cold (Outer)
  return { x: targetX + 0.5, y: 1.5, z: 1.5 }; // Freezing (Complete Miss)
};

// Spline-Chase Camera System
const SplineCinematicCamera: React.FC<{
  bulletPosition: THREE.Vector3;
  isActive: boolean;
  animationProgress: number;
  cinematicPhase: CinematicPhase;
}> = ({ bulletPosition, isActive, animationProgress, cinematicPhase }) => {
  const { camera } = useThree();
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  
  // Define spline curve path
  const cameraPath = useMemo(() => {
    const points = [
      new Vector3(-4, 1, 2),     // Start: Behind gun (saloon view)
      new Vector3(-1, 2.5, 3),   // Arc: High curve for drama
      new Vector3(1, 2, 3),      // Mid: Side view of flight
      new Vector3(3.5, 0.5, 1)   // End: Close-up impact
    ];
    return new CatmullRomCurve3(points);
  }, []);

  useFrame((state, delta) => {
    if (!isActive || !cameraRef.current) return;

    // Smooth camera position along spline
    const splineProgress = dampE(0, animationProgress, 0.1, delta);
    const cameraPosition = cameraPath.getPoint(splineProgress);
    
    // Apply damped movement for buttery smoothness
    cameraRef.current.position.lerp(cameraPosition, dampC(0.1, 0.3, delta));
    
    // Dynamic FOV based on cinematic phase
    let targetFOV = 50;
    switch (cinematicPhase) {
      case 'FLIGHT':
        targetFOV = 80; // Speed stretch effect
        break;
      case 'BULLET_TIME':
        targetFOV = 40; // Macro close-up
        break;
      case 'IMPACT':
        targetFOV = 35; // Ultra close-up
        break;
    }
    
    cameraRef.current.fov = dampE(cameraRef.current.fov, targetFOV, 0.2, delta);
    cameraRef.current.updateProjectionMatrix();
    
    // Always track bullet during flight
    const lookAtTarget = bulletPosition.clone();
    cameraRef.current.lookAt(lookAtTarget);
    
    // Enhanced camera shake for impact
    if (cinematicPhase === 'IMPACT') {
      const shakeIntensity = 0.15;
      const shake = new Vector3(
        (Math.random() - 0.5) * shakeIntensity,
        (Math.random() - 0.5) * shakeIntensity,
        (Math.random() - 0.5) * shakeIntensity * 0.5
      );
      cameraRef.current.position.add(shake);
    }
  });

  return (
    <PerspectiveCamera
      ref={cameraRef}
      makeDefault={isActive}
      position={[-4, 1, 2]}
      fov={50}
    />
  );
};

// Bullet Time Projectile with Time Dilation
const BulletTimeProjectile: React.FC<{
  startPosition: THREE.Vector3;
  targetPosition: THREE.Vector3;
  isActive: boolean;
  onPhaseChange: (phase: CinematicPhase) => void;
  onImpact: () => void;
}> = ({ startPosition, targetPosition, isActive, onPhaseChange, onImpact }) => {
  const bulletRef = useRef<THREE.Group>(null);
  const progress = useRef(0);
  const hasImpacted = useRef(false);
  const [currentPhase, setCurrentPhase] = useState<CinematicPhase>('FLIGHT');

  useFrame((state, delta) => {
    if (!isActive || !bulletRef.current || hasImpacted.current) return;

    // Two-phase time dilation
    let timeMultiplier: number;
    let newPhase: CinematicPhase;
    
    if (progress.current < 0.8) {
      // Phase 1: High-speed travel (0s - 1.2s, 80% distance)
      timeMultiplier = 1.5; // Faster than real-time
      newPhase = 'FLIGHT';
      progress.current += (delta * timeMultiplier) / 1.5;
    } else {
      // Phase 2: Bullet time slow motion (1.2s - 1.5s, 20% distance)
      timeMultiplier = 0.3; // Dramatic slow-motion
      newPhase = 'BULLET_TIME';
      progress.current += (delta * timeMultiplier) / 1.5;
    }
    
    if (newPhase !== currentPhase) {
      setCurrentPhase(newPhase);
      onPhaseChange(newPhase);
    }

    if (progress.current >= 1) {
      progress.current = 1;
      if (!hasImpacted.current) {
        hasImpacted.current = true;
        onPhaseChange('IMPACT');
        onImpact();
      }
      return;
    }

    // Non-linear easing based on phase
    let easedProgress: number;
    if (newPhase === 'FLIGHT') {
      // Quadratic acceleration for speed phase
      easedProgress = progress.current * progress.current;
    } else {
      // Cubic deceleration for bullet time
      const bulletTimeProgress = (progress.current - 0.8) / 0.2;
      easedProgress = 0.8 + (bulletTimeProgress * bulletTimeProgress * bulletTimeProgress) * 0.2;
    }
    
    const currentPos = new THREE.Vector3().lerpVectors(startPosition, targetPosition, easedProgress);
    bulletRef.current.position.copy(currentPos);
    
    // Rotation speed affected by time dilation
    bulletRef.current.rotation.z += delta * 15 * timeMultiplier;
  });

  // Reset when activated
  useEffect(() => {
    if (isActive) {
      progress.current = 0;
      hasImpacted.current = false;
      setCurrentPhase('FLIGHT');
      if (bulletRef.current) {
        bulletRef.current.position.copy(startPosition);
      }
    }
  }, [isActive, startPosition]);

  if (!isActive) return null;

  return (
    <Trail
      width={currentPhase === 'BULLET_TIME' ? 0.15 : 0.1}
      length={currentPhase === 'BULLET_TIME' ? 12 : 8}
      color={currentPhase === 'BULLET_TIME' ? "#FF4500" : "#FFD700"}
      attenuation={(width) => width}
      opacity={0.8}
    >
      <group ref={bulletRef}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.05, 0.15, 8]} />
          {/* Heat Haze Material for bullet time */}
          <MeshDistortMaterial
            color="#B87333"
            metalness={0.9}
            roughness={0.2}
            distort={currentPhase === 'BULLET_TIME' ? 0.3 : 0.1}
            speed={currentPhase === 'BULLET_TIME' ? 2 : 5}
          />
        </mesh>
        {/* Bullet tip */}
        <mesh position={[0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.04, 0.08, 8]} />
          <MeshDistortMaterial 
            color="#CD7F32" 
            metalness={0.9} 
            roughness={0.1}
            distort={currentPhase === 'BULLET_TIME' ? 0.2 : 0.05}
            speed={currentPhase === 'BULLET_TIME' ? 1.5 : 3}
          />
        </mesh>
      </group>
    </Trail>
  );
};

// Enhanced Muzzle Flash with Point Light
const EnhancedMuzzleFlash: React.FC<{
  position: [number, number, number];
  isActive: boolean;
  onComplete: () => void;
}> = ({ position, isActive, onComplete }) => {
  const lightRef = useRef<THREE.PointLight>(null);
  const flashProgress = useRef(0);

  useFrame((state, delta) => {
    if (!isActive || !lightRef.current) return;

    flashProgress.current += delta * 10; // 100ms flash duration

    if (flashProgress.current >= 1) {
      lightRef.current.intensity = 0;
      onComplete();
      return;
    }

    // Exponential decay for realistic flash
    const intensity = 10 * Math.exp(-flashProgress.current * 8);
    lightRef.current.intensity = intensity;
    
    // Color temperature shift during flash
    const hue = 0.1 - (flashProgress.current * 0.05); // Orange to yellow
    lightRef.current.color.setHSL(hue, 1, 0.6);
  });

  useEffect(() => {
    if (isActive) {
      flashProgress.current = 0;
    }
  }, [isActive]);

  return (
    <>
      <pointLight
        ref={lightRef}
        position={position}
        intensity={0}
        distance={5}
        decay={2}
        color="#FFA500"
      />
      {/* Visual flash geometry */}
      {isActive && (
        <mesh position={position}>
          <sphereGeometry args={[0.2, 8, 8]} />
          <meshBasicMaterial 
            color="#FFFFFF" 
            opacity={0.8} 
            transparent 
            emissive="#FFD700"
            emissiveIntensity={2}
          />
        </mesh>
      )}
    </>
  );
};

// Impact Debris Particle System
const ImpactDebris: React.FC<{
  impactPosition: THREE.Vector3;
  isActive: boolean;
  hitLevel: TemperatureLevel | null;
}> = ({ impactPosition, isActive, hitLevel }) => {
  const particleRefs = useRef<THREE.Mesh[]>([]);
  const velocities = useRef<THREE.Vector3[]>([]);
  const [particles] = useState(() => Array.from({ length: 10 }, (_, i) => i));

  useEffect(() => {
    if (isActive) {
      // Initialize particle velocities based on hit accuracy
      velocities.current = particles.map(() => {
        const baseSpeed = hitLevel === 'correct' ? 0.5 : 0.3;
        return new THREE.Vector3(
          (Math.random() - 0.5) * baseSpeed,
          Math.random() * baseSpeed * 0.8,
          (Math.random() - 0.5) * baseSpeed
        );
      });
    }
  }, [isActive, hitLevel, particles]);

  useFrame((state, delta) => {
    if (!isActive) return;

    particleRefs.current.forEach((particle, index) => {
      if (!particle || !velocities.current[index]) return;

      // Apply physics
      particle.position.add(velocities.current[index].clone().multiplyScalar(delta));
      
      // Gravity
      velocities.current[index].y -= delta * 2;
      
      // Fade out over time
      if (particle.material instanceof THREE.MeshBasicMaterial) {
        particle.material.opacity = Math.max(0, particle.material.opacity - delta * 2);
      }
    });
  });

  if (!isActive) return null;

  return (
    <group>
      {particles.map((_, index) => (
        <mesh
          key={index}
          ref={(ref) => ref && (particleRefs.current[index] = ref)}
          position={impactPosition.toArray()}
        >
          <sphereGeometry args={[0.02, 4, 4]} />
          <meshBasicMaterial 
            color={hitLevel === 'correct' ? "#8B4513" : "#D2B48C"} 
            transparent 
            opacity={1}
          />
        </mesh>
      ))}
    </group>
  );
};

// Cinematic State Hook
const useCinematicState = () => {
  const [cinematicPhase, setCinematicPhase] = useState<CinematicPhase>('PREPARATION');
  const [animationProgress, setAnimationProgress] = useState(0);

  const updatePhase = useCallback((phase: CinematicPhase) => {
    setCinematicPhase(phase);
  }, []);

  const reset = useCallback(() => {
    setCinematicPhase('PREPARATION');
    setAnimationProgress(0);
  }, []);

  return {
    cinematicPhase,
    animationProgress,
    updatePhase,
    reset,
    setAnimationProgress
  };
};

// Main Persistent World Component
export const PersistentWorld: React.FC<PersistentWorldProps> = ({
  cameraState,
  isAnimating,
  proximityScore,
  hitLevel,
  onAnimationComplete,
}) => {
  const { cinematicPhase, animationProgress, updatePhase, reset, setAnimationProgress } = useCinematicState();
  const [showFlash, setShowFlash] = useState(false);
  const [showCinematic, setShowCinematic] = useState(false);
  const [showImpact, setShowImpact] = useState(false);
  const [revolverPhase, setRevolverPhase] = useState<'idle' | 'enter' | 'cock' | 'fire'>('idle');
  
  const animationStartTime = useRef(0);
  const impactCoordinates = useRef({ x: 4, y: 0, z: 0 });
  const bulletPosition = useRef(new THREE.Vector3(-2, 0, 0));
  
  const soundEffects = useSoundEffects();

  // Reset animation when becoming active
  useEffect(() => {
    if (isAnimating) {
      setRevolverPhase('enter');
      setShowFlash(false);
      setShowCinematic(false);
      setShowImpact(false);
      impactCoordinates.current = getImpactCoordinates(proximityScore);
      bulletPosition.current.set(-2, 0, 0);
      reset();
    } else {
      setRevolverPhase('idle');
    }
  }, [isAnimating, proximityScore, reset]);

  const handleRevolverPhase = useCallback((completedPhase: string) => {
    switch (completedPhase) {
      case 'enter':
        setRevolverPhase('cock');
        break;
      case 'cock':
        setRevolverPhase('fire');
        setShowFlash(true);
        soundEffects.playGunshot();
        setTimeout(() => {
          setShowCinematic(true);
          animationStartTime.current = Date.now();
        }, 100);
        break;
    }
  }, [soundEffects]);

  const handleFlashComplete = useCallback(() => {
    setShowFlash(false);
  }, []);

  const handleBulletImpact = useCallback(() => {
    setShowImpact(true);
    
    // Play impact sound based on hit level
    switch (hitLevel) {
      case 'correct':
        soundEffects.playCorrect();
        break;
      case 'hot':
        soundEffects.playHot();
        break;
      case 'warm':
        soundEffects.playWarm();
        break;
      case 'cold':
        soundEffects.playCold();
        break;
      default:
        break;
    }
    
    // Recovery phase
    setTimeout(() => {
      updatePhase('RECOVERY');
      setTimeout(() => {
        setShowCinematic(false);
        setShowImpact(false);
        onAnimationComplete();
      }, 1000);
    }, 500);
  }, [hitLevel, soundEffects, onAnimationComplete, updatePhase]);

  // Update animation progress for cinematic camera
  useEffect(() => {
    if (showCinematic) {
      const interval = setInterval(() => {
        const elapsed = (Date.now() - animationStartTime.current) / 1500; // 1.5 seconds
        setAnimationProgress(Math.min(elapsed, 1));
        
        // Update bullet position for camera tracking
        const startPos = new THREE.Vector3(-2, 0, 0);
        const endPos = new THREE.Vector3(
          impactCoordinates.current.x,
          impactCoordinates.current.y,
          impactCoordinates.current.z
        );
        bulletPosition.current.lerpVectors(startPos, endPos, elapsed);
      }, 16); // ~60fps
      
      return () => clearInterval(interval);
    }
  }, [showCinematic, setAnimationProgress]);

  const startPosition = new THREE.Vector3(-2, 0, 0);
  const targetPosition = new THREE.Vector3(
    impactCoordinates.current.x,
    impactCoordinates.current.y,
    impactCoordinates.current.z
  );

  return (
    <>
      {/* Spline Cinematic Camera */}
      <SplineCinematicCamera
        bulletPosition={bulletPosition.current}
        isActive={cameraState === 'CINEMATIC'}
        animationProgress={animationProgress}
        cinematicPhase={cinematicPhase}
      />
      
      {/* Default IDLE Camera */}
      {cameraState === 'IDLE' && (
        <PerspectiveCamera
          makeDefault
          position={[-4, 1, 2]}
          fov={50}
        />
      )}

      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 5, 5]} intensity={1} />
      <pointLight position={[-3, 0, 2]} intensity={0.8} color="#FFA500" />

      {/* Western Revolver */}
      <WesternRevolver
        position={[-2, -1, 0]}
        animationPhase={revolverPhase}
        onPhaseComplete={handleRevolverPhase}
      />

      {/* Enhanced Muzzle Flash */}
      <EnhancedMuzzleFlash
        position={[-0.5, -0.9, 0]}
        isActive={showFlash}
        onComplete={handleFlashComplete}
      />

      {/* Bullet Time Projectile */}
      <BulletTimeProjectile
        startPosition={startPosition}
        targetPosition={targetPosition}
        isActive={showCinematic}
        onPhaseChange={updatePhase}
        onImpact={handleBulletImpact}
      />

      {/* Bullseye Target */}
      <BullseyeTarget
        position={[4, 0, 0]}
        hitLevel={hitLevel}
        showImpact={showImpact}
      />

      {/* Impact Debris */}
      <ImpactDebris
        impactPosition={targetPosition}
        isActive={showImpact}
        hitLevel={hitLevel}
      />
    </>
  );
};