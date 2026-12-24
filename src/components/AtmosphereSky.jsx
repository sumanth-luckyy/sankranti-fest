import { motion, useTransform } from 'framer-motion';

function CumulusCloud({ className = '', tint = '#fff3e0', rimColor = '#fde68a', opacity = 0.85, id = 'c' }) {
  return (
    <svg viewBox="0 0 420 150" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`cloudGrad-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={opacity} />
          <stop offset="52%" stopColor={tint} stopOpacity={opacity * 0.92} />
          <stop offset="100%" stopColor={rimColor} stopOpacity={opacity * 0.55} />
        </linearGradient>
      </defs>
      <path
        d="M54 128h312c30 0 46-18 46-38 0-22-17-37-40-39-8-26-30-42-58-42-22 0-42 10-54 27-11-9-26-14-42-14-31 0-58 20-66 47-6-2-12-3-19-3-25 0-45 14-48 33-18 3-31 13-31 29 0 0 0 0 0 0z"
        fill={`url(#cloudGrad-${id})`}
      />
    </svg>
  );
}

/**
 * Rich royal-cerulean-blue → rosy-cream-cumulus → golden-amber-horizon sky backdrop
 * matching the reference festival aesthetic and shifting seamlessly across scroll depth.
 */
export default function AtmosphereSky({ scrollYProgress, reducedMotion = false }) {
  const skyBg = useTransform(
    scrollYProgress,
    [0, 0.2, 0.42, 0.65, 0.85, 1],
    [
      // Home: electric royal blue zenith transitioning into azure & golden rosy horizon
      'linear-gradient(180deg, #042f8a 0%, #0b56cf 32%, #3b9ef5 60%, #93c5fd 76%, #fcd3a0 90%, #fb923c 100%)',
      // About: deep royal sapphire → sunlit sky → warm peach-gold
      'linear-gradient(180deg, #053590 0%, #0c5dd1 35%, #49a4f6 64%, #fddcb5 86%, #f79c3f 100%)',
      // Events: vivid cobalt → luminous azure → amber horizon
      'linear-gradient(180deg, #063895 0%, #0a68c9 36%, #5bb2f2 66%, #fde29b 86%, #f59e0b 100%)',
      // Rules: cohesive twilight cobalt → warm sunset peach → soft amber
      'linear-gradient(180deg, #0a2d7c 0%, #154eb4 34%, #826296 62%, #ea9348 84%, #f7b742 100%)',
      // Registration: deep royal indigo → warm dusk sunset → marigold gold
      'linear-gradient(180deg, #082468 0%, #1b3f96 34%, #a8522d 68%, #e97e26 88%, #f9c846 100%)',
      // Contact: rich night-sky indigo → horizon ember → golden glow
      'linear-gradient(180deg, #051844 0%, #182b6e 42%, #7d3618 78%, #d98218 100%)',
    ]
  );

  // Low blazing golden sun mirroring reference composition (right-of-center horizon)
  const sunY = useTransform(scrollYProgress, [0, 0.5, 1], ['76vh', '48vh', '78vh']);
  const sunX = useTransform(scrollYProgress, [0, 1], ['67vw', '48vw']);
  const sunScale = useTransform(scrollYProgress, [0, 0.75, 1], [1, 1.15, 1.32]);

  // Layered cloud parallax
  const cloudFarX = useTransform(scrollYProgress, [0, 1], ['0%', '-14%']);
  const cloudNearX = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Morphing Royal-Blue to Golden-Sunset sky */}
      <motion.div className="absolute inset-0" style={{ background: skyBg }} />

      {/* Warm rosy sunset horizon atmospheric wash */}
      <div
        className="absolute inset-x-0 bottom-0 h-[44vh]"
        style={{
          background:
            'radial-gradient(ellipse 90% 65% at 64% 88%, rgba(254, 240, 138, 0.58) 0%, rgba(251, 146, 60, 0.34) 42%, rgba(244, 114, 182, 0.12) 68%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Glowing golden sunset sun disc + radiating crepuscular rays */}
      <motion.div
        style={{ top: sunY, left: sunX, scale: sunScale }}
        className="absolute -translate-x-1/2 -translate-y-1/2"
      >
        <div
          className="sun-rays-spin absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full opacity-28"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, rgba(254,249,195,0.72) 0deg 6deg, transparent 6deg 22deg)',
            maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 10%, rgba(0,0,0,0) 64%)',
            WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,1) 10%, rgba(0,0,0,0) 64%)',
          }}
        />
        <div className="w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] rounded-full bg-amber-300/40 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 sm:w-28 sm:h-28 rounded-full bg-gradient-to-b from-white via-amber-100 to-amber-300 shadow-[0_0_95px_rgba(253,224,71,0.95)]" />
      </motion.div>

      {/* Lush backlit rosy-cream cumulus cloud banks */}
      <motion.div style={{ x: cloudFarX }} className="absolute inset-x-0 top-[24vh]">
        <CumulusCloud
          id="fl"
          tint="#ffe4e6"
          rimColor="#fb923c"
          opacity={0.78}
          className={`w-[340px] sm:w-[500px] absolute left-[-4vw] top-2 ${reducedMotion ? '' : 'animate-float-slow'}`}
        />
        <CumulusCloud
          id="fr"
          tint="#ffedd5"
          rimColor="#fda4af"
          opacity={0.72}
          className="w-[320px] sm:w-[460px] absolute right-[-3vw] top-10"
        />
      </motion.div>

      <motion.div style={{ x: cloudNearX }} className="absolute inset-x-0 top-[46vh]">
        <CumulusCloud
          id="nl"
          tint="#fff1f2"
          rimColor="#fbbf24"
          opacity={0.55}
          className="w-[300px] sm:w-[440px] absolute left-[12vw] top-4"
        />
        <CumulusCloud
          id="nr"
          tint="#fef3c7"
          rimColor="#fb923c"
          opacity={0.62}
          className={`w-[340px] sm:w-[520px] absolute right-[4vw] top-10 ${reducedMotion ? '' : 'animate-float-slow'}`}
        />
      </motion.div>

      {/* Floating warm sunlit dust motes / marigold pollen */}
      {!reducedMotion && (
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(18)].map((_, i) => (
            <motion.span
              key={i}
              className="absolute rounded-full"
              style={{
                width: `${2.5 + (i % 3) * 1.5}px`,
                height: `${2.5 + (i % 3) * 1.5}px`,
                backgroundColor: i % 4 === 0 ? 'rgba(251,146,60,0.75)' : 'rgba(254,249,195,0.75)',
                top: `${10 + ((i * 6.3) % 82)}%`,
                left: `${(i * 7.9) % 100}%`,
              }}
              animate={{
                x: [0, 42 + (i % 4) * 15, 0],
                y: [0, -22 + (i % 3) * 11, 0],
                opacity: [0.16, 0.78, 0.16],
              }}
              transition={{
                duration: 6.5 + (i % 5) * 2.1,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: (i * 0.4) % 4,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
