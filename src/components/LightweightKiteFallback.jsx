import { motion, useTransform } from 'framer-motion';

const FALLBACK_KITES = [
  { xStart: '-8vw', xEnd: '92vw', yStart: '18vh', yEnd: '12vh', color1: '#f97316', color2: '#facc15', scale: 0.9, rot: 14 },
  { xStart: '94vw', xEnd: '-6vw', yStart: '32vh', yEnd: '48vh', color1: '#0284c7', color2: '#facc15', scale: 0.75, rot: -18 },
  { xStart: '8vw', xEnd: '84vw', yStart: '74vh', yEnd: '20vh', color1: '#e11d48', color2: '#fb923c', scale: 0.65, rot: 10 },
  { xStart: '82vw', xEnd: '12vw', yStart: '80vh', yEnd: '28vh', color1: '#059669', color2: '#fde047', scale: 0.58, rot: -12 },
];

function StaticScrollKite({ scrollYProgress, kite }) {
  const x = useTransform(scrollYProgress, [0, 1], [kite.xStart, kite.xEnd]);
  const y = useTransform(scrollYProgress, [0, 1], [kite.yStart, kite.yEnd]);
  const rotate = useTransform(scrollYProgress, [0, 1], [kite.rot, kite.rot + 24]);

  return (
    <motion.div
      style={{ x, y, rotate, scale: kite.scale }}
      className="fixed top-0 left-0 pointer-events-none z-[5] opacity-80"
    >
      <svg width="78" height="106" viewBox="0 0 78 106">
        <polygon points="39,4 72,38 39,74 6,38" fill={kite.color1} stroke="#fff7ed" strokeWidth="2.5" />
        <polygon points="39,4 39,74 6,38" fill={kite.color2} fillOpacity="0.88" />
        <line x1="39" y1="4" x2="39" y2="74" stroke="#78350f" strokeWidth="1.5" />
        <path d="M6 38 Q39 24 72 38" fill="none" stroke="#78350f" strokeWidth="1.5" />
        <polygon points="39,74 30,90 39,86 48,90" fill="#dc2626" />
        <path d="M39 86 Q32 96 42 104" fill="none" stroke="#fde047" strokeWidth="2" />
      </svg>
    </motion.div>
  );
}

/**
 * Lightweight SVG scroll-reactive fallback for low-power devices, no-WebGL browsers,
 * or users with prefers-reduced-motion enabled.
 */
export default function LightweightKiteFallback({ scrollYProgress, reducedMotion = false }) {
  if (reducedMotion) {
    return (
      <div className="fixed inset-0 pointer-events-none z-[5] opacity-60" aria-hidden="true">
        <svg className="absolute top-24 right-10 w-16 h-22" viewBox="0 0 78 106">
          <polygon points="39,4 72,38 39,74 6,38" fill="#f97316" stroke="#fff7ed" strokeWidth="2.5" />
          <polygon points="39,4 39,74 6,38" fill="#facc15" fillOpacity="0.9" />
        </svg>
        <svg className="absolute top-52 left-8 w-12 h-16" viewBox="0 0 78 106">
          <polygon points="39,4 72,38 39,74 6,38" fill="#0284c7" stroke="#fff7ed" strokeWidth="2.5" />
          <polygon points="39,4 39,74 6,38" fill="#fde047" fillOpacity="0.9" />
        </svg>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-[5]" aria-hidden="true">
      {FALLBACK_KITES.map((kite, i) => (
        <StaticScrollKite key={i} scrollYProgress={scrollYProgress} kite={kite} />
      ))}
    </div>
  );
}
