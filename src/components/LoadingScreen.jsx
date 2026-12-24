import { motion, AnimatePresence } from 'framer-motion';

export default function LoadingScreen({ visible, festivalName = 'Sankranti Fest', edition = '2027' }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.55, ease: 'easeInOut' } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-b from-[#042f8a] via-[#0b56cf] to-[#fb923c] text-white"
          role="status"
          aria-live="polite"
          aria-label="Loading Sankranti Fest"
        >
          <div className="absolute w-80 h-80 rounded-full bg-amber-300/35 blur-3xl pointer-events-none" />

          <motion.div
            animate={{ y: [-10, 10, -10], rotate: [-6, 6, -6] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            className="relative mb-6 drop-shadow-[0_18px_32px_rgba(4,20,64,0.45)]"
          >
            <svg width="98" height="130" viewBox="0 0 98 130">
              <g transform="rotate(8 49 52)">
                <polygon points="49,8 88,48 49,48" fill="#f97316" />
                <polygon points="49,8 49,48 10,48" fill="#dc2626" />
                <polygon points="49,48 88,48 49,92" fill="#facc15" />
                <polygon points="49,48 49,92 10,48" fill="#7e22ce" />
                <polygon points="49,8 88,48 49,92 10,48" fill="none" stroke="#fffdf7" strokeWidth="3" />
                <line x1="49" y1="8" x2="49" y2="92" stroke="#fef3c7" strokeWidth="2" />
                <path d="M10 48 Q49 30 88 48" fill="none" stroke="#fef3c7" strokeWidth="2" />
                <motion.path
                  d="M49 92 Q32 110 20 124"
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  animate={{ d: ['M49 92 Q32 110 20 124', 'M49 92 Q42 114 32 126', 'M49 92 Q32 110 20 124'] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.path
                  d="M49 92 Q42 112 34 125"
                  fill="none"
                  stroke="#fde047"
                  strokeWidth="3"
                  strokeLinecap="round"
                  animate={{ d: ['M49 92 Q42 112 34 125', 'M49 92 Q56 112 46 126', 'M49 92 Q42 112 34 125'] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                />
              </g>
            </svg>
          </motion.div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-amber-100 mb-1">
            Makar Sankranti Celebration
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold hero-title-cream">
            {festivalName} <span className="hero-title-gold">{edition}</span>
          </h1>

          <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-white/25">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-300"
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
