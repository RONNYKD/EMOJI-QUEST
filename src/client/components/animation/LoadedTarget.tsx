import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { ProximityLevel } from '@/lib/impactPositionCalculator';

interface LoadedTargetProps {
  position: [number, number, number];
  scale?: number;
  rotation?: [number, number, number];
  hitLevel: ProximityLevel | null;
  impactPosition: [number, number] | null;
  showImpact: boolean;
}

const RING_COLORS: Record<string, string> = {
  correct: '#FFD700',
  hot: '#FF4444',
  warm: '#FF8C00',
  cold: '#6CB4EE',
  freezing: '#1E3A5F',
};

const LoadedTarget: React.FC<LoadedTargetProps> = ({
  position,
  scale = 1.0,
  rotation = [0, Math.PI, 0],
  hitLevel,
  impactPosition,
  showImpact,
}) => {
  const { scene } = useGLTF('./models/target.glb');
  const groupRef = useRef<THREE.Group>(null);
  const impactRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<{ intensity: number }>({ intensity: 0 });

  const clonedScene = useMemo(() => {
    const clone = scene.clone();
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        child.material = (child.material as THREE.Material).clone();
      }
    });
    return clone;
  }, [scene]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Gentle idle sway
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.y = rotation[1] + Math.sin(t * 0.5) * 0.008;
    groupRef.current.rotation.z = Math.sin(t * 0.3) * 0.005;

    // Ring glow pulse on impact
    if (showImpact && hitLevel && hitLevel !== 'freezing') {
      glowRef.current.intensity = Math.min(glowRef.current.intensity + delta * 4, 1.5);
      const glowColor = new THREE.Color(RING_COLORS[hitLevel] || '#FFD700');
      clonedScene.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          child.material.emissive = glowColor;
          child.material.emissiveIntensity = glowRef.current.intensity * 0.3;
        }
      });
    }

    // Impact hole scale animation
    if (impactRef.current && showImpact) {
      impactRef.current.scale.lerp(
        new THREE.Vector3(1, 1, 1),
        delta * 8
      );
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale} rotation={rotation}>
      <primitive object={clonedScene} />

      {/* Impact hole */}
      {showImpact && impactPosition && !hitLevel?.includes('freezing') && (
        <mesh
          ref={impactRef}
          position={[impactPosition[0], impactPosition[1], 0.05]}
          scale={[0.01, 0.01, 0.01]}
        >
          <circleGeometry args={[0.04, 16]} />
          <meshBasicMaterial color="#1a0a00" side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Impact glow light */}
      {showImpact && impactPosition && hitLevel === 'correct' && (
        <pointLight
          position={[impactPosition[0], impactPosition[1], 0.2]}
          color="#FFD700"
          intensity={2}
          distance={1.5}
        />
      )}
    </group>
  );
};

export default LoadedTarget;
