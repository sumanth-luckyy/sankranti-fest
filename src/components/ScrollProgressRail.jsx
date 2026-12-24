import { motion, useSpring, useTransform } from 'framer-motion';

const SECTION_NODES = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'events', label: 'Events' },
  { id: 'rules', label: 'Rules' },
  { id: 'register', label: 'Register' },
  { id: 'contact', label: 'Contact' },
];

/**
 * Floating right-edge desktop altitude rail linking all 6 sections with a
 * glowing golden kite indicator riding actual scroll progress.
 */
export default function ScrollProgressRail({ scrollYProgress }) {
  const smooth = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });
  const heightPct = useTransform(smooth, [0, 1], ['0%', '100%']);
  const kiteTop = useTransform(smooth, [0, 1], ['0%', '100%']);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <aside
      aria-label="Section scroll progress"
      className="fixed right-4 xl:right-6 top-1/2 -translate-y-1/2 z-40 hidden xl:flex flex-col items-center pointer-events-auto"
    >
      <div className="relative h-52 w-[2px] rounded-full bg-white/25 backdrop-blur-sm">
        <motion.div
          style={{ height: heightPct }}
          className="w-full rounded-full bg-gradient-to-b from-amber-200 via-yellow-300 to-orange-500 shadow-[0_0_10px_rgba(251,191,36,0.9)]"
        />

        {/* Miniature golden kite marker tracking exact scroll depth */}
        <motion.div
          style={{ top: kiteTop }}
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        >
          <svg width="16" height="20" viewBox="0 0 16 20" className="drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]">
            <polygon points="8,1 15,8 8,16 1,8" fill="#facc15" stroke="#fffdf7" strokeWidth="1.2" />
            <polygon points="8,1 8,16 1,8" fill="#ef4444" />
            <path d="M8 16 Q6 18 8 19.5" fill="none" stroke="#fde047" strokeWidth="1" />
          </svg>
        </motion.div>

        {/* Interactive section jump dots */}
        <div className="absolute inset-0 flex flex-col justify-between items-center">
          {SECTION_NODES.map((node) => (
            <button
              key={node.id}
              type="button"
              onClick={() => scrollTo(node.id)}
              aria-label={`Jump to ${node.label}`}
              className="group relative h-2.5 w-2.5 rounded-full bg-white/50 hover:bg-amber-300 hover:scale-150 transition-all"
            >
              <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[#041d52]/90 border border-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100 opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
                {node.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
