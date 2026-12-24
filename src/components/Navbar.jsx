import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, User, Ticket } from 'lucide-react';

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'events', label: 'Events' },
  { id: 'rules', label: 'Rules' },
  { id: 'register', label: 'Registration' },
  { id: 'contact', label: 'Contact' },
];

export default function Navbar({
  festivalName = 'Sankranti Fest',
  subtitle = 'Fly · Celebrate · Unite',
}) {
  const [activeId, setActiveId] = useState('home');
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-28% 0px -48% 0px', threshold: [0.1, 0.3, 0.55] }
    );
    sections.forEach((s) => observer.observe(s));

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, []);

  const handleNavClick = (id) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? 'py-2.5' : 'py-4 sm:py-5'
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
        {/* Top-Left Festival Logo */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 text-left group shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-xl"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 drop-shadow-[0_4px_12px_rgba(249,115,22,0.45)]">
            <svg width="36" height="40" viewBox="0 0 36 40" aria-hidden="true">
              <polygon points="18,2 33,16 18,16" fill="#f97316" />
              <polygon points="18,2 18,16 3,16" fill="#dc2626" />
              <polygon points="18,16 33,16 18,30" fill="#facc15" />
              <polygon points="18,16 18,30 3,16" fill="#9333ea" />
              <polygon points="18,2 33,16 18,30 3,16" fill="none" stroke="#fff7ed" strokeWidth="1.5" />
              <path d="M18 30 Q10 35 6 38" fill="none" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M18 30 Q14 36 12 39" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="leading-tight">
            <span className="block text-sm sm:text-base font-bold tracking-tight text-white drop-shadow">
              {festivalName}
            </span>
            <span className="block text-[10px] font-medium tracking-[0.14em] text-sky-100/90">
              {subtitle}
            </span>
          </span>
        </button>

        {/* Center Glass Pill Navigation (matches reference capsule) */}
        <nav
          aria-label="Primary navigation"
          className={`hidden lg:flex items-center gap-1 rounded-full px-3 py-1.5 transition-all duration-300 ${
            scrolled
              ? 'bg-[#041d52]/82 backdrop-blur-xl border border-white/25 shadow-[0_14px_38px_rgba(2,12,40,0.45)]'
              : 'glass-nav-pill'
          }`}
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`relative px-4 py-1.5 text-[13px] font-medium rounded-full transition-colors ${
                  isActive ? 'text-amber-300' : 'text-white/90 hover:text-white'
                }`}
              >
                <span className="relative z-10">{link.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="nav-gold-underline"
                    className="absolute left-3 right-3 -bottom-1 h-[2.5px] rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400 shadow-[0_0_12px_rgba(251,191,36,0.95)]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Admin Login Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/admin"
            className="hidden sm:inline-flex items-center gap-2 rounded-full glass-nav-pill hover:bg-white/20 px-4 py-2 text-xs font-semibold text-white transition-all"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#07368c]">
              <User className="h-3 w-3" />
            </span>
            Admin Login
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex lg:hidden h-9 w-9 items-center justify-center rounded-full glass-nav-pill text-white"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden mx-4 mt-2.5 rounded-3xl bg-[#041d52]/92 backdrop-blur-xl border border-white/25 p-4 shadow-2xl"
          >
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => {
                const isActive = activeId === link.id;
                return (
                  <li key={link.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(link.id)}
                      className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-gradient-to-r from-amber-400/25 to-orange-500/25 text-amber-200 border border-amber-300/35'
                          : 'text-white/90 hover:bg-white/10'
                      }`}
                    >
                      {link.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 pt-3 border-t border-white/15 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleNavClick('register')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl btn-sankranti-gold px-3 py-2.5 text-xs font-bold text-slate-950"
              >
                <Ticket className="h-3.5 w-3.5" />
                Register
              </button>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2.5 text-xs font-semibold text-white"
              >
                <User className="h-3.5 w-3.5" />
                Admin Login
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
