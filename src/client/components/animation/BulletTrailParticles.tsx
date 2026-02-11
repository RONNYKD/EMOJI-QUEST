import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface BulletTrailParticlesProps {
  bulletPosition: [number, number, number];
  isActive: boolean;
  progress: number;
}

const TRAIL_LENGTH = 80;

const BulletTrailParticles: React.FC<BulletTrailParticlesProps> = ({
  bulletPosition,
  isActive,
  progress,
}) => {
  const pointsRef = useRef<THREE.Points>(null);
  const headIndex = useRef(0);
  const initialized = useRef(false);

  const positionArray = useMemo(() => {
    const arr = new Float32Array(TRAIL_LENGTH * 3);
    // Initialize all positions to origin (off-screen)
    arr.fill(0);
    return arr;
  }, []);

  const opacityArray = useMemo(() => {
    const arr = new Float32Array(TRAIL_LENGTH);
    arr.fill(0);
    return arr;
  }, []);

  const sizeArray = useMemo(() => {
    const arr = new Float32Array(TRAIL_LENGTH);
    for (let i = 0; i < TRAIL_LENGTH; i++) {
      arr[i] = 0.04;
    }
    return arr;
  }, []);

  // Reset on activation
  const prevActive = useRef(false);
  if (isActive && !prevActive.current) {
    positionArray.fill(0);
    opacityArray.fill(0);
    headIndex.current = 0;
    initialized.current = false;
  }
  prevActive.current = isActive;

  useFrame(() => {
    if (!isActive || !pointsRef.current) return;

    // Write current bullet position at head
    const idx = headIndex.current % TRAIL_LENGTH;
    positionArray[idx * 3] = bulletPosition[0];
    positionArray[idx * 3 + 1] = bulletPosition[1];
    positionArray[idx * 3 + 2] = bulletPosition[2];
    headIndex.current++;
    initialized.current = true;

    // Update opacity: newest = 1.0, oldest = 0.0
    const totalWritten = Math.min(headIndex.current, TRAIL_LENGTH);
    for (let i = 0; i < TRAIL_LENGTH; i++) {
      const age = (headIndex.current - i - 1) % TRAIL_LENGTH;
      if (i < totalWritten) {
        // Compute how old this particle is (0 = newest, totalWritten-1 = oldest)
        const ringIdx = ((headIndex.current - 1 - i) % TRAIL_LENGTH + TRAIL_LENGTH) % TRAIL_LENGTH;
        const relativeAge = i / totalWritten;
        opacityArray[ringIdx] = Math.max(0, 1 - relativeAge) * (1 - progress * 0.3);
      }
    }

    // Update buffer attributes
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    posAttr.needsUpdate = true;
  });

  if (!isActive) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          array={positionArray}
          count={TRAIL_LENGTH}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#FFD700"
        size={0.04}
        transparent
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
};

export default BulletTrailParticles;
