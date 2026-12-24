import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import KiteMesh from './KiteMesh';

function HeroKiteRig({ pointerRef, isDraggingRef }) {
  const rigRef = useRef();
  const stringRef = useRef();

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

  const anchor = useMemo(() => new THREE.Vector3(-1.8, -3.9, -1.0), []);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (rigRef.current) {
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      // Iconic diagonal hero banking posture matching the festival reference
      const targetRotY = px * 0.58 - 0.16 + Math.sin(t * 0.85) * 0.12;
      const targetRotX = -py * 0.32 + 0.06 + Math.cos(t * 1.1) * 0.07;
      const targetRotZ = -px * 0.22 + 0.26 + Math.sin(t * 0.72) * 0.06;

      const targetX = px * 0.52 + Math.sin(t * 0.65) * 0.12;
      const targetY = 0.55 + py * 0.38 + Math.sin(t * 1.25) * 0.16;

      const dampSpeed = isDraggingRef.current ? 10 : 4.5;
      rigRef.current.rotation.y = THREE.MathUtils.damp(rigRef.current.rotation.y, targetRotY, dampSpeed, delta);
      rigRef.current.rotation.x = THREE.MathUtils.damp(rigRef.current.rotation.x, targetRotX, dampSpeed, delta);
      rigRef.current.rotation.z = THREE.MathUtils.damp(rigRef.current.rotation.z, targetRotZ, dampSpeed, delta);
      rigRef.current.position.x = THREE.MathUtils.damp(rigRef.current.position.x, targetX, dampSpeed, delta);
      rigRef.current.position.y = THREE.MathUtils.damp(rigRef.current.position.y, targetY, dampSpeed, delta);

      if (stringRef.current) {
        const attr = stringRef.current.geometry.attributes.position;
        const sx = rigRef.current.position.x - 0.04;
        const sy = rigRef.current.position.y - 0.05;
        const sz = rigRef.current.position.z + 0.05;
        const mx = (sx + anchor.x) * 0.5 + 0.3 + Math.sin(t * 1.35) * 0.12;
        const my = (sy + anchor.y) * 0.5 - 0.62;
        const mz = (sz + anchor.z) * 0.5 - 0.1;

        for (let i = 0; i < 18; i++) {
          const s = i / 17;
          const inv = 1 - s;
          attr.setXYZ(
            i,
            inv * inv * sx + 2 * inv * s * mx + s * s * anchor.x,
            inv * inv * sy + 2 * inv * s * my + s * s * anchor.y,
            inv * inv * sz + 2 * inv * s * mz + s * s * anchor.z
          );
        }
        attr.needsUpdate = true;
      }
    }
  });

  return (
    <>
      <group ref={rigRef} scale={1.18} position={[0, 0.55, 0]}>
        <KiteMesh
          paletteId="reference-hero"
          flutterSpeed={4.6}
          flutterAmp={0.052}
          phase={0.4}
          ribbonDriftX={-0.52}
          ribbonCount={5}
          showRibbons={true}
        />
      </group>
      <line ref={stringRef} geometry={stringGeometry}>
        <lineBasicMaterial color="#fffbeb" transparent opacity={0.58} />
      </line>
    </>
  );
}

/**
 * Interactive 3D flagship Hero Patang Kite — crimson, fiery orange, golden yellow,
 * and royal purple with 5 fluttering silk ribbons streaming in the breeze.
 */
export default function InteractiveHeroKite({ fallback = false }) {
  const containerRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleMove = (clientX, clientY) => {
      const rect = el.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const onMouseMove = (e) => handleMove(e.clientX, e.clientY);
    const onTouchStart = (e) => {
      isDraggingRef.current = true;
      if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchMove = (e) => {
      if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onTouchEnd = () => {
      isDraggingRef.current = false;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  if (fallback) {
    return (
      <div
        ref={containerRef}
        className="relative flex h-[280px] sm:h-[360px] lg:h-[460px] w-full items-center justify-center select-none"
      >
        <svg
          viewBox="0 0 280 340"
          className="h-full max-h-[380px] w-auto drop-shadow-[0_24px_38px_rgba(4,20,64,0.45)] animate-float-slow"
          aria-label="Sankranti Fest kite"
        >
          <g transform="rotate(14 140 140)">
            <polygon points="140,18 242,126 140,126" fill="#f97316" />
            <polygon points="140,18 140,126 38,126" fill="#dc2626" />
            <polygon points="140,126 242,126 140,248" fill="#facc15" />
            <polygon points="140,126 140,248 38,126" fill="#7e22ce" />
            <polygon points="140,18 242,126 140,248 38,126" fill="none" stroke="#fff7ed" strokeWidth="5" />
            <line x1="140" y1="18" x2="140" y2="248" stroke="#fef3c7" strokeWidth="3.5" />
            <path d="M38 126 Q140 82 242 126" fill="none" stroke="#fef3c7" strokeWidth="3.5" />
            <path d="M140 248 Q84 282 40 318" fill="none" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" />
            <path d="M140 248 Q98 296 58 332" fill="none" stroke="#facc15" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M140 248 Q118 290 88 330" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-[280px] sm:h-[380px] lg:h-[520px] w-full touch-pan-y select-none cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Sankranti kite — move cursor or touch to tilt"
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.15, 5.2], fov: 44 }}
        gl={{ alpha: true, antialias: true }}
        style={{ background: 'transparent' }}
      >
        <hemisphereLight args={['#93c5fd', '#fb923c', 1.25]} />
        <directionalLight position={[4, 6, 5]} intensity={2.4} color="#fffbeb" />
        <directionalLight position={[-4, -1, 3]} intensity={0.95} color="#facc15" />
        <HeroKiteRig pointerRef={pointerRef} isDraggingRef={isDraggingRef} />
      </Canvas>
    </div>
  );
}
