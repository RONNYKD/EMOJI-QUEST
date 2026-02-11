import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface CameraKeyframe {
  time: number;
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  easing: 'linear' | 'easeOutQuad' | 'easeInOutCubic' | 'easeOutCubic';
}

interface CinematicCameraProps {
  elapsedTime: number;
  bulletPosition?: [number, number, number];
  shakeIntensity?: number;
}

// Easing functions
const easingFns: Record<string, (t: number) => number> = {
  linear: (t: number) => t,
  easeOutQuad: (t: number) => t * (2 - t),
  easeInOutCubic: (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  easeOutCubic: (t: number) => 1 - Math.pow(1 - t, 3),
};

const KEYFRAMES: CameraKeyframe[] = [
  // Setup (0-0.8s): Close-up side angle, subtle dolly
  { time: 0.0,  position: [-1.5, 0.2, 2.5],  lookAt: [-2, -0.3, 0],     fov: 55, easing: 'easeInOutCubic' },
  { time: 0.8,  position: [-1.2, 0.15, 2.2], lookAt: [-1.8, -0.3, 0],   fov: 52, easing: 'easeInOutCubic' },
  // Ignition (0.8-1.3s): Pull back
  { time: 1.0,  position: [-0.5, 0.2, 2.0],  lookAt: [-0.5, -0.2, 0],   fov: 60, easing: 'easeOutQuad' },
  // Chase begin (1.3-2.0s)
  { time: 1.3,  position: [0.5, 0.3, 1.5],   lookAt: [1.5, 0.2, -0.5],  fov: 65, easing: 'easeOutQuad' },
  // Mid-flight (2.0s)
  { time: 2.0,  position: [2.0, 0.5, 1.0],   lookAt: [3.5, 0.5, -1.5],  fov: 60, easing: 'easeOutQuad' },
  // Approach (2.5-3.5s)
  { time: 2.8,  position: [3.5, 0.6, 0.8],   lookAt: [5.0, 0.5, -2.0],  fov: 55, easing: 'easeInOutCubic' },
  { time: 3.5,  position: [4.5, 0.5, 1.5],   lookAt: [6.0, 0.5, -2.0],  fov: 45, easing: 'easeInOutCubic' },
  // Impact (3.8-4.3s)
  { time: 4.0,  position: [4.0, 0.5, 2.5],   lookAt: [6.0, 0.5, -2.0],  fov: 40, easing: 'easeOutCubic' },
  // Reveal (4.3-6.5s)
  { time: 5.0,  position: [5.0, 0.5, 2.0],   lookAt: [6.0, 0.5, -2.0],  fov: 35, easing: 'easeInOutCubic' },
  { time: 6.5,  position: [5.2, 0.5, 1.8],   lookAt: [6.0, 0.5, -2.0],  fov: 35, easing: 'easeInOutCubic' },
];

const CinematicCamera: React.FC<CinematicCameraProps> = ({
  elapsedTime,
  bulletPosition,
  shakeIntensity = 0,
}) => {
  const { camera } = useThree();
  const currentPos = useRef(new THREE.Vector3(-1.5, 0.2, 2.5));
  const currentLookAt = useRef(new THREE.Vector3(-2, -0.3, 0));
  const currentFov = useRef(55);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetLookAt = useMemo(() => new THREE.Vector3(), []);
  const tempVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const perspCam = camera as THREE.PerspectiveCamera;

    // Find current keyframe segment
    let segmentStart = KEYFRAMES[0];
    let segmentEnd = KEYFRAMES[KEYFRAMES.length - 1];

    for (let i = 0; i < KEYFRAMES.length - 1; i++) {
      if (elapsedTime >= KEYFRAMES[i].time && elapsedTime < KEYFRAMES[i + 1].time) {
        segmentStart = KEYFRAMES[i];
        segmentEnd = KEYFRAMES[i + 1];
        break;
      }
    }

    // If past last keyframe, hold on last
    if (elapsedTime >= KEYFRAMES[KEYFRAMES.length - 1].time) {
      segmentStart = KEYFRAMES[KEYFRAMES.length - 1];
      segmentEnd = KEYFRAMES[KEYFRAMES.length - 1];
    }

    // Calculate progress within segment
    const segmentDuration = segmentEnd.time - segmentStart.time;
    const rawProgress = segmentDuration > 0
      ? Math.min(Math.max((elapsedTime - segmentStart.time) / segmentDuration, 0), 1)
      : 1;

    // Apply easing
    const easeFn = easingFns[segmentEnd.easing] || easingFns.linear;
    const easedProgress = easeFn(rawProgress);

    // Interpolate target position
    targetPos.set(
      THREE.MathUtils.lerp(segmentStart.position[0], segmentEnd.position[0], easedProgress),
      THREE.MathUtils.lerp(segmentStart.position[1], segmentEnd.position[1], easedProgress),
      THREE.MathUtils.lerp(segmentStart.position[2], segmentEnd.position[2], easedProgress),
    );

    // Interpolate target lookAt
    targetLookAt.set(
      THREE.MathUtils.lerp(segmentStart.lookAt[0], segmentEnd.lookAt[0], easedProgress),
      THREE.MathUtils.lerp(segmentStart.lookAt[1], segmentEnd.lookAt[1], easedProgress),
      THREE.MathUtils.lerp(segmentStart.lookAt[2], segmentEnd.lookAt[2], easedProgress),
    );

    // During chase phase (t=1.3-2.5), dynamically blend lookAt toward bullet
    if (bulletPosition && elapsedTime >= 1.3 && elapsedTime <= 2.8) {
      tempVec.set(bulletPosition[0], bulletPosition[1], bulletPosition[2]);
      const blendFactor = 0.7; // 70% bullet, 30% keyframe
      targetLookAt.lerp(tempVec, blendFactor);
    }

    // Interpolate FOV
    const targetFov = THREE.MathUtils.lerp(segmentStart.fov, segmentEnd.fov, easedProgress);

    // Apply exponential damping (framerate-independent)
    const dampFactor = 1 - Math.exp(-8 * delta);
    currentPos.current.lerp(targetPos, dampFactor);
    currentLookAt.current.lerp(targetLookAt, dampFactor);
    currentFov.current = THREE.MathUtils.lerp(currentFov.current, targetFov, dampFactor);

    // Camera shake
    let shakeOffset = tempVec.set(0, 0, 0);
    if (shakeIntensity > 0.001) {
      const t = elapsedTime * 100; // High frequency time base
      shakeOffset.set(
        Math.sin(t * 0.30) * Math.cos(t * 0.42) * shakeIntensity * 0.08,
        Math.sin(t * 0.42) * Math.cos(t * 0.36) * shakeIntensity * 0.08,
        Math.sin(t * 0.36) * Math.cos(t * 0.30) * shakeIntensity * 0.05,
      );
    }

    // Apply to camera
    perspCam.position.copy(currentPos.current).add(shakeOffset);
    perspCam.lookAt(currentLookAt.current);
    perspCam.fov = currentFov.current;
    perspCam.updateProjectionMatrix();
  });

  return null;
};

export default CinematicCamera;
