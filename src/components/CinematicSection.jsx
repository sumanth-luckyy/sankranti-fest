import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';

/**
 * Wraps each section in a continuous scroll-choreographed transition.
 * Unlike static `whileInView` fade-ins, transforms respond directly to actual
 * scroll position in BOTH directions — gliding smoothly down and reversing cleanly up.
 */
export default function CinematicSection({
  id,
  children,
  className = '',
  showWindVeil = true,
  reducedMotion = false,
}) {
  const sectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.45,
  });

  // Reversible entrance -> focus plateau -> graceful exit
  const y = useTransform(smooth, [0, 0.24, 0.78, 1], [64, 0, 0, -48]);
  const scale = useTransform(smooth, [0, 0.24, 0.78, 1], [0.965, 1, 1, 0.975]);
  const opacity = useTransform(smooth, [0, 0.16, 0.84, 1], [0.22, 1, 1, 0.35]);

  // Subtle horizontal golden wind ribbon drifting across section boundaries
  const veilX = useTransform(smooth, [0, 1], ['-18%', '18%']);
  const veilOpacity = useTransform(smooth, [0, 0.22, 0.5, 0.78, 1], [0, 0.65, 0.22, 0.55, 0]);

  if (reducedMotion) {
    return (
      <section id={id} ref={sectionRef} className={`relative z-10 ${className}`}>
        {children}
      </section>
    );
  }

  return (
    <section
      id={id}
      ref={sectionRef}
      className={`relative z-10 ${className}`}
    >
      {showWindVeil && (
        <motion.div
          aria-hidden="true"
          style={{ x: veilX, opacity: veilOpacity }}
          className="pointer-events-none absolute -top-12 inset-x-[-20%] h-24 overflow-hidden"
        >
          <div
            className="w-full h-full"
            style={{
              background:
                'radial-gradient(ellipse 65% 50% at 50% 50%, rgba(254, 240, 138, 0.18) 0%, rgba(251, 146, 60, 0.08) 45%, rgba(255, 255, 255, 0) 75%)',
            }}
          />
        </motion.div>
      )}

      <motion.div style={{ y, scale, opacity }}>
        {children}
      </motion.div>
    </section>
  );
}

/**
 * Scroll-linked masked headline reveal that smoothly animates both down and up.
 */
export function ScrollRevealHeader({ badge, title, subtitle, className = '' }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const titleY = useTransform(smooth, [0, 1], [38, 0]);
  const titleOpacity = useTransform(smooth, [0, 0.55, 1], [0.15, 0.85, 1]);
  const badgeScale = useTransform(smooth, [0, 1], [0.88, 1]);
  const lineWidth = useTransform(smooth, [0, 1], ['0%', '100%']);

  return (
    <div ref={ref} className={`text-center max-w-3xl mx-auto mb-12 sm:mb-16 ${className}`}>
      {badge && (
        <motion.div style={{ scale: badgeScale, opacity: titleOpacity }} className="inline-block mb-4">
          <span className="inline-flex items-center gap-2 rounded-full glass-nav-pill px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
            {badge}
          </span>
        </motion.div>
      )}

      <div className="overflow-hidden py-1">
        <motion.h2
          style={{ y: titleY, opacity: titleOpacity }}
          className="font-display text-4xl sm:text-6xl font-bold tracking-tight hero-title-cream"
        >
          {title}
        </motion.h2>
      </div>

      {/* Expanding golden horizon line */}
      <div className="mx-auto mt-3 h-[2px] w-28 overflow-hidden rounded-full bg-white/15">
        <motion.div
          style={{ width: lineWidth }}
          className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400"
        />
      </div>

      {subtitle && (
        <motion.p
          style={{ y: titleY, opacity: titleOpacity }}
          className="mt-4 text-sm sm:text-base text-white/95 leading-relaxed drop-shadow max-w-2xl mx-auto"
        >
          {subtitle}
        </motion.p>
      )}
    </div>
  );
}
