import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface MuzzleFlashParticlesProps {
  position: [number, number, number];
  isActive: boolean;
  onComplete?: () => void;
}

const SPARK_COUNT = 16;
const SMOKE_COUNT = 8;
const FLASH_DURATION = 0.5;

const MuzzleFlashParticles: React.FC<MuzzleFlashParticlesProps> = ({
  position,
  isActive,
  onComplete,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.Mesh>(null);
  const coneRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const sparksRef = useRef<THREE.InstancedMesh>(null);
  const smokeRef = useRef<THREE.Points>(null);
  const elapsedRef = useRef(0);
  const completeFiredRef = useRef(false);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Pre-allocate spark velocities
  const sparkVelocities = useMemo(() => {
    const vels: THREE.Vector3[] = [];
    for (let i = 0; i < SPARK_COUNT; i++) {
      const angle = (i / SPARK_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const spread = Math.random() * 0.4 + 0.1;
      vels.push(new THREE.Vector3(
        Math.cos(angle) * spread * 3,
        Math.sin(angle) * spread * 3 + Math.random() * 2,
        (Math.random() - 0.5) * 2 + 2 // primary direction outward
      ));
    }
    return vels;
  }, []);

  // Pre-allocate spark positions
  const sparkPositions = useMemo(() =>
    sparkVelocities.map(() => new THREE.Vector3(0, 0, 0))
  , [sparkVelocities]);

  // Smoke particle positions
  const smokePositionArray = useMemo(() => new Float32Array(SMOKE_COUNT * 3), []);
  const smokeSizeArray = useMemo(() => {
    const arr = new Float32Array(SMOKE_COUNT);
    for (let i = 0; i < SMOKE_COUNT; i++) {
      arr[i] = 0.03 + Math.random() * 0.05;
    }
    return arr;
  }, []);

  const smokeVelocities = useMemo(() => {
    const vels: THREE.Vector3[] = [];
    for (let i = 0; i < SMOKE_COUNT; i++) {
      vels.push(new THREE.Vector3(
        (Math.random() - 0.5) * 0.5,
        Math.random() * 0.8 + 0.3,
        (Math.random() - 0.5) * 0.3 + 0.5
      ));
    }
    return vels;
  }, []);

  // Reset on activation
  const prevActive = useRef(false);
  if (isActive && !prevActive.current) {
    elapsedRef.current = 0;
    completeFiredRef.current = false;
    sparkPositions.forEach(p => p.set(0, 0, 0));
    smokePositionArray.fill(0);
  }
  prevActive.current = isActive;

  useFrame((_, delta) => {
    if (!isActive || !groupRef.current) return;

    elapsedRef.current += delta;
    const t = elapsedRef.current;

    // Flash sphere (0 - 0.05s)
    if (flashRef.current) {
      if (t < 0.05) {
        flashRef.current.visible = true;
        const s = (t / 0.05) * 0.3;
        flashRef.current.scale.set(s, s, s);
      } else {
        flashRef.current.visible = false;
      }
    }

    // Flame cone (0 - 0.12s)
    if (coneRef.current) {
      if (t < 0.12) {
        coneRef.current.visible = true;
        const progress = t / 0.12;
        const s = progress < 0.5 ? progress * 2 : 2 - progress * 2;
        coneRef.current.scale.set(s * 0.15, s * 0.15, s * 0.4);
        if (coneRef.current.material instanceof THREE.MeshBasicMaterial) {
          coneRef.current.material.opacity = 1 - progress;
        }
      } else {
        coneRef.current.visible = false;
      }
    }

    // Dynamic light
    if (lightRef.current) {
      if (t < 0.2) {
        lightRef.current.intensity = (1 - t / 0.2) * 8;
      } else {
        lightRef.current.intensity = 0;
      }
    }

    // Sparks (instanced mesh)
    if (sparksRef.current && t < 0.4) {
      for (let i = 0; i < SPARK_COUNT; i++) {
        sparkPositions[i].addScaledVector(sparkVelocities[i], delta);
        // Gravity
        sparkPositions[i].y -= delta * 3;

        dummy.position.copy(sparkPositions[i]);
        const sparkScale = Math.max(0, 1 - t / 0.4) * 0.03;
        dummy.scale.set(sparkScale, sparkScale, sparkScale);
        dummy.updateMatrix();
        sparksRef.current.setMatrixAt(i, dummy.matrix);
      }
      sparksRef.current.instanceMatrix.needsUpdate = true;
    }
    if (sparksRef.current) {
      sparksRef.current.visible = t < 0.4;
    }

    // Smoke puffs
    if (smokeRef.current && t < FLASH_DURATION) {
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const idx = i * 3;
        smokePositionArray[idx] += smokeVelocities[i].x * delta;
        smokePositionArray[idx + 1] += smokeVelocities[i].y * delta;
        smokePositionArray[idx + 2] += smokeVelocities[i].z * delta;
      }
      const posAttr = smokeRef.current.geometry.attributes.position as THREE.BufferAttribute;
      posAttr.needsUpdate = true;
      if (smokeRef.current.material instanceof THREE.PointsMaterial) {
        smokeRef.current.material.opacity = Math.max(0, 1 - t / FLASH_DURATION) * 0.6;
      }
    }
    if (smokeRef.current) {
      smokeRef.current.visible = t < FLASH_DURATION;
    }

    // Complete callback
    if (t >= FLASH_DURATION && !completeFiredRef.current) {
      completeFiredRef.current = true;
      if (onComplete) onComplete();
    }
  });

  if (!isActive) return null;

  return (
    <group ref={groupRef} position={position}>
      {/* Flash sphere */}
      <mesh ref={flashRef} visible={false}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial
          color="#FFFFCC"
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Flame cone */}
      <mesh ref={coneRef} visible={false} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[1, 1, 8]} />
        <meshBasicMaterial
          color="#FF8C00"
          transparent
          opacity={1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Point light */}
      <pointLight ref={lightRef} color="#FFA500" intensity={0} distance={8} />

      {/* Sparks (instanced) */}
      <instancedMesh ref={sparksRef} args={[undefined, undefined, SPARK_COUNT]} visible={false}>
        <sphereGeometry args={[1, 4, 4]} />
        <meshBasicMaterial
          color="#FFD700"
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Smoke puffs */}
      <points ref={smokeRef} visible={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            array={smokePositionArray}
            count={SMOKE_COUNT}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#CCAA88"
          size={0.08}
          transparent
          opacity={0.6}
          blending={THREE.NormalBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
};

export default MuzzleFlashParticles;
