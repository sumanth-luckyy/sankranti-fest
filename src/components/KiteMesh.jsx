import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getKiteTexture, KITE_PALETTES } from './KiteTextures';

function createPatangSailGeometry(segments = 10) {
  const geom = new THREE.PlaneGeometry(1.44, 1.44, segments, segments);
  geom.rotateZ(Math.PI / 4);

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const newY = y < 0 ? y * 1.13 : y * 0.96;
    // Aerodynamic dihedral curvature catching golden sunset highlights
    const bow = -0.125 * x * x - 0.04 * Math.abs(newY);
    pos.setXYZ(i, x, newY, bow);
  }
  geom.computeVertexNormals();

  const basePositions = new Float32Array(pos.array.length);
  basePositions.set(pos.array);
  geom.userData.basePositions = basePositions;
  return geom;
}

function createCrossSparGeometry() {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.99, 0.06, -0.12),
    new THREE.Vector3(0, 0.27, 0.025),
    new THREE.Vector3(0.99, 0.06, -0.12)
  );
  return new THREE.TubeGeometry(curve, 20, 0.017, 6, false);
}

function createTailGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(-0.24, -0.45);
  shape.lineTo(0, -0.34);
  shape.lineTo(0.24, -0.45);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function createRibbonGeometry(length = 1.9, width = 0.056, segments = 16) {
  const geom = new THREE.PlaneGeometry(width, length, 1, segments);
  geom.translate(0, -length / 2, 0);
  const basePositions = new Float32Array(geom.attributes.position.array.length);
  basePositions.set(geom.attributes.position.array);
  geom.userData.basePositions = basePositions;
  return geom;
}

/**
 * Photorealistic curved 3D Indian Patang Kite with multi-strand silk ribbons,
 * dynamic wind fluttering, and sunlit translucent sheen.
 */
export default function KiteMesh({
  paletteId = 'reference-hero',
  flutterSpeed = 4.2,
  flutterAmp = 0.042,
  phase = 0,
  showRibbons = true,
  ribbonDriftX = -0.32,
  ribbonCount = 5,
  castShadow = false,
}) {
  const sailRef = useRef();
  const tailRef = useRef();
  const ribbonRefs = useRef([]);

  const palette = useMemo(
    () => KITE_PALETTES.find((p) => p.id === paletteId) || KITE_PALETTES[0],
    [paletteId]
  );

  const texture = useMemo(() => getKiteTexture(palette.id), [palette.id]);
  const sailGeometry = useMemo(() => createPatangSailGeometry(10), []);
  const crossSparGeometry = useMemo(() => createCrossSparGeometry(), []);
  const tailGeometry = useMemo(() => createTailGeometry(), []);

  const ribbonSpecs = useMemo(() => {
    if (!showRibbons) return [];
    const total = Math.max(2, Math.min(5, ribbonCount));
    return Array.from({ length: total }, (_, idx) => ({
      geom: createRibbonGeometry(idx === 0 ? 2.15 : 1.45 + (idx % 2) * 0.42, idx === 0 ? 0.068 : 0.048, 16),
      offsetX: (idx - (total - 1) / 2) * 0.11,
      spreadFactor: (idx - (total - 1) / 2) * 0.24,
      color: palette.ribbonColors[idx % palette.ribbonColors.length],
    }));
  }, [showRibbons, ribbonCount, palette.ribbonColors]);

  useEffect(() => {
    return () => {
      sailGeometry.dispose();
      crossSparGeometry.dispose();
      tailGeometry.dispose();
      ribbonSpecs.forEach((s) => s.geom.dispose());
    };
  }, [sailGeometry, crossSparGeometry, tailGeometry, ribbonSpecs]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + phase;

    if (sailRef.current) {
      const pos = sailRef.current.geometry.attributes.position;
      const base = sailRef.current.geometry.userData.basePositions;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const bz = base[i * 3 + 2];
        const edgeWeight = Math.min(1, Math.abs(bx) * 0.85 + Math.max(0, -by) * 0.55);
        const wave =
          Math.sin(t * flutterSpeed + bx * 3.8 + by * 2.5) * flutterAmp * edgeWeight +
          Math.cos(t * (flutterSpeed * 1.45) - by * 4.2) * (flutterAmp * 0.45) * edgeWeight;
        pos.setZ(i, bz + wave);
      }
      pos.needsUpdate = true;
    }

    if (tailRef.current) {
      tailRef.current.rotation.x = Math.sin(t * (flutterSpeed * 1.25)) * 0.22;
      tailRef.current.rotation.z = Math.cos(t * (flutterSpeed * 0.72)) * 0.09 + ribbonDriftX * 0.25;
    }

    ribbonRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const spec = ribbonSpecs[idx];
      if (!spec) return;
      const pos = mesh.geometry.attributes.position;
      const base = mesh.geometry.userData.basePositions;
      const rPhase = t * (flutterSpeed * 0.92) + idx * 1.15;

      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const dist = Math.abs(by);
        // Wind sweeps the ribbons gracefully sideways & undulating like silk
        const windSweep = ribbonDriftX * dist * 1.12 + spec.spreadFactor * dist * 0.5;
        const swayX = windSweep + Math.sin(rPhase + dist * 3.1) * 0.16 * dist;
        const swayZ = Math.cos(rPhase * 1.12 + dist * 2.6) * 0.13 * dist;
        const liftY = Math.sin(rPhase * 0.7 + dist * 2.0) * 0.05 * dist;
        pos.setXYZ(i, bx + swayX, by + liftY, swayZ);
      }
      pos.needsUpdate = true;
    });
  });

  return (
    <group>
      <mesh ref={sailRef} geometry={sailGeometry} castShadow={castShadow}>
        <meshPhysicalMaterial
          map={texture}
          side={THREE.DoubleSide}
          roughness={0.42}
          metalness={0.05}
          clearcoat={0.28}
          clearcoatRoughness={0.45}
          emissive={new THREE.Color('#fbbf24')}
          emissiveIntensity={0.14}
        />
      </mesh>

      {/* Bamboo spine */}
      <mesh position={[0, -0.09, 0.018]}>
        <cylinderGeometry args={[0.015, 0.012, 2.06, 6]} />
        <meshStandardMaterial color="#78350f" roughness={0.72} />
      </mesh>

      {/* Bowed bamboo cross-spar */}
      <mesh geometry={crossSparGeometry}>
        <meshStandardMaterial color="#92400e" roughness={0.68} />
      </mesh>

      {/* Classic bridle knot */}
      <mesh position={[0, 0.16, 0.06]}>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.55} />
      </mesh>

      {/* Triangular forked tail */}
      <mesh ref={tailRef} geometry={tailGeometry} position={[0, -1.09, -0.03]}>
        <meshStandardMaterial color={palette.tailColor} side={THREE.DoubleSide} roughness={0.52} />
      </mesh>

      {/* Multi-strand colorful silk streamers */}
      {showRibbons && (
        <group position={[0, -1.36, -0.04]}>
          {ribbonSpecs.map((spec, idx) => (
            <mesh
              key={idx}
              ref={(el) => (ribbonRefs.current[idx] = el)}
              geometry={spec.geom}
              position={[spec.offsetX, idx === 0 ? -0.03 : 0.02, -idx * 0.008]}
            >
              <meshStandardMaterial
                color={spec.color}
                side={THREE.DoubleSide}
                roughness={0.45}
                emissive={new THREE.Color(spec.color)}
                emissiveIntensity={0.12}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
