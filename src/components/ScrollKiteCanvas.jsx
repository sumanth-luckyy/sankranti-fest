import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import KiteMesh from './KiteMesh';

/**
 * 11 richly choreographed 3D flying kites recreating the sky density of the reference
 * across ALL 6 sections — sweeping diagonally, rising bottom-to-top, soaring near margins,
 * and reversing smoothly when scrolling back up.
 */
const KITE_FLIGHT_CONFIGS = [
  {
    id: 'k1-upper-left-violet',
    paletteId: 'violet-gold',
    scale: 0.62,
    speedFactor: 1.0,
    phase: 0.2,
    flutterSpeed: 4.3,
    ribbonDriftX: 0.34,
    ribbonCount: 3,
    anchor: [-8.2, -6.8, -1.2],
    points: [
      [-5.6, 2.5, -1.2],
      [-4.2, 3.3, -0.4],
      [-1.0, 3.9, -0.9],
      [4.2, 3.1, -0.5],
      [6.8, 1.8, -1.0],
      [5.5, -0.8, -1.8],
      [6.9, 2.3, -1.2],
    ],
    showRibbons: true,
  },
  {
    id: 'k2-upper-right-reference',
    paletteId: 'reference-hero',
    scale: 0.56,
    speedFactor: 1.12,
    phase: 1.4,
    flutterSpeed: 4.6,
    ribbonDriftX: -0.35,
    ribbonCount: 3,
    anchor: [9.2, -7.0, -1.8],
    points: [
      [7.1, 2.6, -2.0],
      [5.2, 1.5, -0.6],
      [1.8, 3.9, -1.5],
      [-4.4, 2.7, -0.4],
      [-6.8, 0.3, -1.2],
      [-5.8, -1.9, -2.2],
      [-7.0, 2.8, -1.5],
    ],
    showRibbons: true,
  },
  {
    id: 'k3-close-margin-left',
    paletteId: 'marigold-sunset',
    scale: 0.88,
    speedFactor: 0.94,
    phase: 2.3,
    flutterSpeed: 3.9,
    ribbonDriftX: 0.3,
    ribbonCount: 4,
    anchor: [-9.6, -7.4, 0.8],
    points: [
      [-7.8, -0.6, 0.7],
      [-6.2, 1.2, 1.4],
      [-6.9, 2.5, 0.9],
      [-5.9, 3.5, 1.3],
      [-6.6, 0.9, 1.5],
      [-5.6, -1.3, 1.0],
      [-7.0, 2.2, 0.8],
    ],
    showRibbons: true,
  },
  {
    id: 'k4-close-margin-right',
    paletteId: 'jaipur-rose',
    scale: 0.82,
    speedFactor: 1.06,
    phase: 3.7,
    flutterSpeed: 4.4,
    ribbonDriftX: -0.38,
    ribbonCount: 4,
    anchor: [9.6, -7.5, 0.5],
    points: [
      [7.7, -1.6, 0.3],
      [6.3, 0.4, 1.2],
      [7.1, 2.6, 0.7],
      [5.9, 3.5, 1.4],
      [6.7, -0.1, 1.1],
      [5.8, -1.8, 0.5],
      [7.1, 2.5, 0.4],
    ],
    showRibbons: true,
  },
  {
    id: 'k5-mid-emerald-right',
    paletteId: 'emerald-amber',
    scale: 0.48,
    speedFactor: 1.18,
    phase: 4.2,
    flutterSpeed: 4.9,
    ribbonDriftX: -0.3,
    ribbonCount: 3,
    anchor: [7.5, -7.6, -3.5],
    points: [
      [5.2, 0.5, -3.0],
      [4.1, 2.6, -2.5],
      [-2.2, 3.4, -3.2],
      [-5.9, 1.4, -2.8],
      [-3.5, -1.4, -3.6],
      [3.8, 0.9, -2.9],
      [5.8, 2.8, -3.2],
    ],
    showRibbons: true,
  },
  {
    id: 'k6-mid-left-amber',
    paletteId: 'bandhani-saffron',
    scale: 0.44,
    speedFactor: 1.0,
    phase: 0.7,
    flutterSpeed: 4.8,
    ribbonDriftX: 0.28,
    ribbonCount: 2,
    anchor: [-6.0, -7.6, -3.8],
    points: [
      [-6.0, 0.6, -3.5],
      [-3.8, 2.1, -3.0],
      [1.8, 3.7, -3.6],
      [5.8, 2.4, -3.1],
      [2.8, -1.0, -3.9],
      [-4.2, 0.4, -3.4],
      [-6.3, 2.9, -3.5],
    ],
    showRibbons: true,
  },
  {
    id: 'k7-rising-sky',
    paletteId: 'royal-peacock',
    scale: 0.5,
    speedFactor: 1.22,
    phase: 5.1,
    flutterSpeed: 5.1,
    ribbonDriftX: -0.25,
    ribbonCount: 3,
    anchor: [2.2, -8.0, -3.2],
    points: [
      [3.8, -3.8, -3.6],
      [5.0, -0.6, -2.9],
      [1.6, 1.8, -3.4],
      [-4.8, 2.8, -2.6],
      [-6.0, 3.9, -3.2],
      [2.6, 2.2, -3.6],
      [5.5, 3.6, -3.0],
    ],
    showRibbons: true,
  },
  {
    id: 'k8-far-horizon-1',
    paletteId: 'sky-tricolor',
    scale: 0.28,
    speedFactor: 0.85,
    phase: 1.9,
    flutterSpeed: 5.5,
    ribbonDriftX: 0.2,
    ribbonCount: 2,
    anchor: [-5.5, -8.0, -6.2],
    points: [
      [-8.4, 1.8, -6.2],
      [-3.2, 3.2, -5.8],
      [2.8, 2.9, -6.0],
      [7.8, 1.4, -5.5],
      [3.4, 3.8, -6.2],
      [-3.8, 3.5, -5.9],
      [-7.4, 2.2, -6.1],
    ],
    showRibbons: false,
  },
  {
    id: 'k9-far-horizon-2',
    paletteId: 'violet-gold',
    scale: 0.26,
    speedFactor: 1.15,
    phase: 3.3,
    flutterSpeed: 5.3,
    ribbonDriftX: -0.2,
    ribbonCount: 2,
    anchor: [5.5, -8.0, -6.0],
    points: [
      [7.6, -0.2, -5.8],
      [3.2, 2.2, -5.0],
      [-2.1, 3.6, -5.6],
      [-7.2, 2.0, -5.2],
      [-3.0, -0.8, -5.9],
      [2.9, 1.1, -5.4],
      [6.6, 3.2, -5.2],
    ],
    showRibbons: false,
  },
  {
    id: 'k10-far-horizon-3',
    paletteId: 'emerald-amber',
    scale: 0.24,
    speedFactor: 0.92,
    phase: 2.8,
    flutterSpeed: 5.6,
    ribbonDriftX: 0.2,
    ribbonCount: 2,
    anchor: [-2.0, -8.2, -6.6],
    points: [
      [-4.2, -0.2, -6.6],
      [1.2, 1.4, -6.2],
      [6.2, 2.8, -6.4],
      [2.0, 4.1, -6.6],
      [-4.6, 2.9, -6.2],
      [-7.4, 0.8, -6.5],
      [-3.4, 2.6, -6.4],
    ],
    showRibbons: false,
  },
  {
    id: 'k11-sunset-ascender',
    paletteId: 'reference-hero',
    scale: 0.36,
    speedFactor: 1.08,
    phase: 4.8,
    flutterSpeed: 4.8,
    ribbonDriftX: 0.3,
    ribbonCount: 3,
    anchor: [4.0, -8.0, -4.6],
    points: [
      [4.2, -2.5, -4.8],
      [-2.4, -0.2, -4.2],
      [-5.6, 2.0, -4.5],
      [-1.4, 3.8, -4.0],
      [4.8, 3.4, -4.4],
      [6.4, 1.2, -4.7],
      [2.8, 3.6, -4.2],
    ],
    showRibbons: false,
  },
];

function FlyingKiteActor({ config, scrollProgressRef, isMobile }) {
  const groupRef = useRef();
  const stringLineRef = useRef();
  const prevProgressRef = useRef(0);
  const smoothedProgressRef = useRef(0);

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        config.points.map(([x, y, z]) => new THREE.Vector3(x * (isMobile ? 0.6 : 1), y, z)),
        false,
        'catmullrom',
        0.55
      ),
    [config.points, isMobile]
  );

  const stringGeometry = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18 * 3), 3));
    return geom;
  }, []);

  useEffect(() => {
    return () => {
      stringGeometry.dispose();
    };
  }, [stringGeometry]);

  const anchorVec = useMemo(
    () => new THREE.Vector3(config.anchor[0] * (isMobile ? 0.58 : 1), config.anchor[1], config.anchor[2]),
    [config.anchor, isMobile]
  );

  const tempPos = useMemo(() => new THREE.Vector3(), []);
  const tempTan = useMemo(() => new THREE.Vector3(), []);
  const tempMid = useMemo(() => new THREE.Vector3(), []);
  const tempPt = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime() + config.phase;

    const target = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
    smoothedProgressRef.current = THREE.MathUtils.damp(
      smoothedProgressRef.current,
      target,
      4.2,
      delta
    );

    const scrollDelta = smoothedProgressRef.current - prevProgressRef.current;
    prevProgressRef.current = smoothedProgressRef.current;

    const u = THREE.MathUtils.clamp(
      (smoothedProgressRef.current * config.speedFactor) % 1.0001,
      0,
      1
    );
    curve.getPointAt(u, tempPos);
    curve.getTangentAt(Math.min(0.999, Math.max(0.001, u)), tempTan);

    // Gentle continuous wind drift even when the user pauses scrolling
    const windX = Math.sin(t * 0.85) * 0.28 + Math.cos(t * 0.35) * 0.14;
    const windY = Math.cos(t * 1.1) * 0.19;
    const windZ = Math.sin(t * 0.6) * 0.09;

    const x = tempPos.x + windX;
    const y = tempPos.y + windY;
    const z = tempPos.z + windZ;

    if (groupRef.current) {
      groupRef.current.position.set(x, y, z);

      const depthScale = THREE.MathUtils.mapLinear(z, -6.8, 1.8, 0.72, 1.2);
      const mobileScale = isMobile ? 0.7 : 1.0;
      groupRef.current.scale.setScalar(config.scale * depthScale * mobileScale);

      const bankZ = -tempTan.x * 0.4 + scrollDelta * -15 + Math.sin(t * 1.45) * 0.11;
      const yawY = Math.sin(t * 0.72) * 0.24 + tempTan.x * 0.34;
      const pitchX = tempTan.y * 0.24 + Math.cos(t * 1.05) * 0.08;

      groupRef.current.rotation.set(pitchX, yawY, bankZ);
    }

    if (stringLineRef.current) {
      const attr = stringLineRef.current.geometry.attributes.position;
      const startX = x;
      const startY = y - 0.1;
      const startZ = z;

      tempMid.set(
        (startX + anchorVec.x) * 0.5 + Math.sin(t * 0.78) * 0.28,
        (startY + anchorVec.y) * 0.5 - 1.15,
        (startZ + anchorVec.z) * 0.5 - 0.3
      );

      for (let i = 0; i <= 17; i++) {
        const s = i / 17;
        const inv = 1 - s;
        tempPt.set(
          inv * inv * startX + 2 * inv * s * tempMid.x + s * s * anchorVec.x,
          inv * inv * startY + 2 * inv * s * tempMid.y + s * s * anchorVec.y,
          inv * inv * startZ + 2 * inv * s * tempMid.z + s * s * anchorVec.z
        );
        attr.setXYZ(i, tempPt.x, tempPt.y, tempPt.z);
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={groupRef}>
        <KiteMesh
          paletteId={config.paletteId}
          flutterSpeed={config.flutterSpeed}
          flutterAmp={0.044}
          phase={config.phase}
          ribbonDriftX={config.ribbonDriftX}
          ribbonCount={config.ribbonCount}
          showRibbons={config.showRibbons && !isMobile}
        />
      </group>
      <line ref={stringLineRef} geometry={stringGeometry}>
        <lineBasicMaterial color="#fff7ed" transparent opacity={0.32} />
      </line>
    </>
  );
}

function DynamicSkyLighting({ scrollProgressRef }) {
  const keyLightRef = useRef();
  const morningColor = useMemo(() => new THREE.Color('#fffbeb'), []);
  const goldenColor = useMemo(() => new THREE.Color('#fde047'), []);
  const sunsetColor = useMemo(() => new THREE.Color('#fb923c'), []);
  const outColor = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const p = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
    if (p < 0.55) {
      outColor.lerpColors(morningColor, goldenColor, p / 0.55);
    } else {
      outColor.lerpColors(goldenColor, sunsetColor, (p - 0.55) / 0.45);
    }
    if (keyLightRef.current) {
      keyLightRef.current.color.copy(outColor);
      keyLightRef.current.position.set(7 - p * 12, 8 - p * 3.5, 6);
    }
  });

  return (
    <>
      <hemisphereLight args={['#93c5fd', '#f59e0b', 1.1]} />
      <directionalLight ref={keyLightRef} position={[7, 8, 6]} intensity={2.25} color="#fffbeb" />
      <directionalLight position={[-6, -1, 4]} intensity={0.7} color="#60a5fa" />
    </>
  );
}

export default function ScrollKiteCanvas({ scrollProgressRef, isMobile, lowPower }) {
  const activeKites = useMemo(() => {
    if (isMobile || lowPower) {
      return KITE_FLIGHT_CONFIGS.filter((_, i) => [0, 1, 2, 4, 6, 7].includes(i));
    }
    return KITE_FLIGHT_CONFIGS;
  }, [isMobile, lowPower]);

  return (
    <div className="fixed inset-0 pointer-events-none z-[6]" aria-hidden="true">
      <Canvas
        dpr={isMobile || lowPower ? [1, 1.35] : [1, 1.75]}
        camera={{ position: [0, 0.2, 8.8], fov: 44, near: 0.1, far: 40 }}
        gl={{ alpha: true, antialias: !lowPower, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        <DynamicSkyLighting scrollProgressRef={scrollProgressRef} />
        {activeKites.map((config) => (
          <FlyingKiteActor
            key={config.id}
            config={config}
            scrollProgressRef={scrollProgressRef}
            isMobile={isMobile}
          />
        ))}
      </Canvas>
    </div>
  );
}
