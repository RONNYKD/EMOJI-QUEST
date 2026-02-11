import React, { useRef, useMemo, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface LoadedBulletProps {
  startPosition: [number, number, number];
  targetPosition: [number, number, number];
  isActive: boolean;
  flightDuration?: number;
  scale?: number;
  onProgress?: (t: number, worldPos: [number, number, number]) => void;
  onImpact?: () => void;
}

const easeInQuad = (t: number): number => t * t;
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

const twoPhaseEase = (t: number): number => {
  if (t < 0.6) {
    return easeInQuad(t / 0.6) * 0.6;
  }
  return 0.6 + easeOutCubic((t - 0.6) / 0.4) * 0.4;
};

const LoadedBullet: React.FC<LoadedBulletProps> = ({
  startPosition,
  targetPosition,
  isActive,
  flightDuration = 2.5,
  scale = 0.5,
  onProgress,
  onImpact,
}) => {
  const { scene } = useGLTF('./models/bullet.glb');
  const groupRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);
  const impactFiredRef = useRef(false);
  const startVec = useMemo(() => new THREE.Vector3(...startPosition), [startPosition]);
  const endVec = useMemo(() => new THREE.Vector3(...targetPosition), [targetPosition]);
  const currentPos = useMemo(() => new THREE.Vector3(), []);

  const clonedScene = useMemo(() => {
    const clone = scene.clone();
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        const mat = (child.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
        if (mat.metalness !== undefined) {
          mat.metalness = 0.95;
          mat.roughness = 0.1;
        }
        child.material = mat;
      }
    });
    return clone;
  }, [scene]);

  // Reset when isActive changes
  const prevActive = useRef(false);
  if (isActive && !prevActive.current) {
    elapsedRef.current = 0;
    impactFiredRef.current = false;
  }
  prevActive.current = isActive;

  useFrame((state, delta) => {
    if (!groupRef.current || !isActive) {
      if (groupRef.current) groupRef.current.visible = false;
      return;
    }

    groupRef.current.visible = true;
    elapsedRef.current += delta;

    const rawProgress = Math.min(elapsedRef.current / flightDuration, 1);
    const easedProgress = twoPhaseEase(rawProgress);

    // Interpolate position
    currentPos.lerpVectors(startVec, endVec, easedProgress);

    // Add slight wobble
    const wobble = Math.sin(rawProgress * Math.PI * 6) * 0.015 * (1 - rawProgress);
    currentPos.y += wobble;

    groupRef.current.position.copy(currentPos);

    // Orient bullet to face direction of travel (straight line)
    const direction = new THREE.Vector3().subVectors(endVec, startVec).normalize();

    // Use lookAt to orient the bullet horizontally along its path
    const tempObj = new THREE.Object3D();
    tempObj.position.copy(currentPos);
    tempObj.lookAt(endVec);

    // Apply rotation with bullet pointing forward (adjust based on model's default orientation)
    // Most bullet models point along their Y-axis, so rotate 90 degrees
    groupRef.current.quaternion.copy(tempObj.quaternion);
    groupRef.current.rotateX(Math.PI / 2); // Rotate to horizontal

    // Report progress
    if (onProgress) {
      onProgress(rawProgress, [currentPos.x, currentPos.y, currentPos.z]);
    }

    // Fire impact callback
    if (rawProgress >= 1 && !impactFiredRef.current) {
      impactFiredRef.current = true;
      if (onImpact) onImpact();
    }
  });

  return (
    <group ref={groupRef} scale={scale} visible={false}>
      <primitive object={clonedScene} />
      <pointLight color="#FF6B00" intensity={1.5} distance={2} />
    </group>
  );
};

export default LoadedBullet;
