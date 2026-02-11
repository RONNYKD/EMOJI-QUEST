import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export type RevolverPhase = 'setup' | 'ignition' | 'recoil' | 'idle';

interface LoadedRevolverProps {
  position: [number, number, number];
  scale?: number;
  rotation?: [number, number, number];
  phase: RevolverPhase;
}

const easeOutElastic = (t: number): number => {
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1;
};

const LoadedRevolver: React.FC<LoadedRevolverProps> = ({
  position,
  scale = 0.5,
  rotation = [0, Math.PI / 2, 0],
  phase,
}) => {
  const { scene } = useGLTF('./models/revolver.glb');
  const groupRef = useRef<THREE.Group>(null);
  const phaseTimeRef = useRef(0);
  const prevPhaseRef = useRef<RevolverPhase>(phase);
  const basePosition = useRef(new THREE.Vector3(...position));

  const clonedScene = useMemo(() => {
    const clone = scene.clone();
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        const mat = (child.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
        if (mat.metalness !== undefined) {
          mat.metalness = 0.9;
          mat.roughness = 0.2;
          mat.envMapIntensity = 1.5;
        }
        child.material = mat;
      }
    });
    return clone;
  }, [scene]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Reset phase timer on phase change
    if (phase !== prevPhaseRef.current) {
      phaseTimeRef.current = 0;
      prevPhaseRef.current = phase;
    }
    phaseTimeRef.current += delta;

    const t = phaseTimeRef.current;
    const group = groupRef.current;

    switch (phase) {
      case 'setup': {
        // Subtle breathing animation
        group.position.set(
          basePosition.current.x,
          basePosition.current.y + Math.sin(state.clock.elapsedTime * 2) * 0.005,
          basePosition.current.z
        );
        group.rotation.set(rotation[0], rotation[1], rotation[2]);
        break;
      }
      case 'ignition': {
        // Sharp backward recoil
        const recoilProgress = Math.min(t / 0.15, 1);
        const recoilAmount = easeOutElastic(recoilProgress) * 0.2;
        group.position.set(
          basePosition.current.x - recoilAmount,
          basePosition.current.y + recoilAmount * 0.3,
          basePosition.current.z
        );
        // Slight upward kick rotation
        group.rotation.set(
          rotation[0] - recoilAmount * 0.5,
          rotation[1],
          rotation[2]
        );
        break;
      }
      case 'recoil': {
        // Settling oscillation
        const damping = Math.exp(-3 * t);
        const oscillation = Math.sin(t * 12) * damping * 0.05;
        group.position.set(
          basePosition.current.x + oscillation,
          basePosition.current.y + Math.abs(oscillation) * 0.3,
          basePosition.current.z
        );
        group.rotation.set(
          rotation[0] - oscillation * 2,
          rotation[1],
          rotation[2]
        );
        break;
      }
      case 'idle':
      default: {
        group.position.set(
          basePosition.current.x,
          basePosition.current.y,
          basePosition.current.z
        );
        group.rotation.set(rotation[0], rotation[1], rotation[2]);
        break;
      }
    }
  });

  return (
    <group ref={groupRef} position={position} scale={scale} rotation={rotation}>
      <primitive object={clonedScene} />
    </group>
  );
};

export default LoadedRevolver;
