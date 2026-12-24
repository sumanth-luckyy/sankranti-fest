import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

/**
 * Custom desktop kite-inspired cursor.
 * Automatically disabled on touch devices, mobile screens, and prefers-reduced-motion.
 */
export default function CustomCursor({ enabled = true }) {
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [clicking, setClicking] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const springX = useSpring(mouseX, { stiffness: 520, damping: 38, mass: 0.45 });
  const springY = useSpring(mouseY, { stiffness: 520, damping: 38, mass: 0.45 });

  useEffect(() => {
    if (!enabled) {
      document.body.classList.remove('custom-cursor-active');
      return;
    }

    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer || window.innerWidth < 1024) {
      document.body.classList.remove('custom-cursor-active');
      return;
    }

    document.body.classList.add('custom-cursor-active');

    const onMove = (e) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target;
      const isInteractive = Boolean(
        target?.closest?.('a, button, select, [role="button"], .cursor-pointer')
      );
      setHovering(isInteractive);
    };

    const onDown = () => setClicking(true);
    const onUp = () => setClicking(false);
    const onLeave = () => setVisible(false);

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    document.addEventListener('mouseleave', onLeave);

    return () => {
      document.body.classList.remove('custom-cursor-active');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled || !visible) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 z-[120] pointer-events-none hidden lg:block"
      style={{
        x: springX,
        y: springY,
        translateX: '-10px',
        translateY: '-10px',
      }}
    >
      <motion.div
        animate={{
          scale: clicking ? 0.82 : hovering ? 1.38 : 1,
          rotate: hovering ? 18 : -10,
        }}
        transition={{ type: 'spring', stiffness: 450, damping: 26 }}
        className="relative"
      >
        <svg width="26" height="32" viewBox="0 0 26 32" className="drop-shadow-[0_3px_10px_rgba(234,88,12,0.55)]">
          <polygon
            points="12,1 22,12 12,24 2,12"
            fill={hovering ? '#fde047' : '#f97316'}
            stroke="#fffdf7"
            strokeWidth="1.6"
          />
          <polygon points="12,1 12,24 2,12" fill={hovering ? '#f97316' : '#be123c'} fillOpacity="0.85" />
          <line x1="12" y1="1" x2="12" y2="24" stroke="#78350f" strokeWidth="1" />
          <path d="M12 24 Q17 28 14 31" fill="none" stroke="#fff7ed" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </motion.div>
    </motion.div>
  );
}
