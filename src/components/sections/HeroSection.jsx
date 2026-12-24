import { Suspense, lazy } from 'react';
import { motion, useTransform } from 'framer-motion';
import { ArrowRight, CalendarDays, MapPin, ChevronDown } from 'lucide-react';
import CountdownTimer from '../CountdownTimer';
import ThreeErrorBoundary from '../ThreeErrorBoundary';

const InteractiveHeroKite = lazy(() => import('../InteractiveHeroKite'));

export default function HeroSection({ settings, useLightweightKite, scrollYProgress }) {
  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Smooth parallax on the natural Sankranti sunset horizon as the user scrolls down
  const horizonY = useTransform(scrollYProgress, [0, 0.3], ['0%', '14%']);
  const horizonScale = useTransform(scrollYProgress, [0, 0.3], [1, 1.09]);
  const horizonOpacity = useTransform(scrollYProgress, [0, 0.24, 0.42], [1, 0.72, 0]);
  const titleY = useTransform(scrollYProgress, [0, 0.24], ['0px', '-76px']);
  const titleScale = useTransform(scrollYProgress, [0, 0.24], [1, 0.94]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.22], [1, 0]);

  return (
    <section
      id="home"
      className="relative z-10 min-h-screen flex flex-col justify-between overflow-x-clip pt-24 pb-8 sm:pt-28"
    >
      {/* Pure natural Sankranti sunset horizon (Gangireddu bull + Pongal cart + sugarcane + palms).
          NO imaginary college building and NO temple. Top alpha-masked into the live royal-blue sky
          so all kites fly dynamically in 3D Three.js across the entire viewport. */}
      <motion.div
        style={{ y: horizonY, scale: horizonScale, opacity: horizonOpacity }}
        className="pointer-events-none absolute inset-0 z-[2] overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute inset-x-0 bottom-0 h-[72vh] sm:h-[78vh] lg:h-[84vh]"
          style={{
            maskImage:
              'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.08) 20%, rgba(0,0,0,0.72) 48%, rgba(0,0,0,1) 68%)',
            WebkitMaskImage:
              'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.08) 20%, rgba(0,0,0,0.72) 48%, rgba(0,0,0,1) 68%)',
          }}
        >
          <img
            src="/assets/hero-sankranti-horizon.jpg"
            alt=""
            className="w-full h-full object-cover object-[50%_78%] brightness-[1.03] saturate-[1.08]"
          />
        </div>
        {/* Dedicated left-side placement container for the ACTUAL Rama Chandra College of Engineering photo
            once provided by the user (save as public/assets/rce-building.jpg). */}
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#3a1806]/55 via-transparent to-transparent" />
      </motion.div>

      {/* Flagship Interactive 3D Hero Patang Kite — upper-right sky composition */}
      <div className="pointer-events-auto relative lg:absolute lg:top-[8vh] lg:right-[-1vw] xl:right-[2vw] z-[15] mx-auto w-[280px] sm:w-[340px] lg:w-[460px] xl:w-[520px] order-2 lg:order-none -mt-4 lg:mt-0">
        <ThreeErrorBoundary fallback={<InteractiveHeroKite fallback={true} />}>
          <Suspense fallback={null}>
            <InteractiveHeroKite fallback={useLightweightKite} />
          </Suspense>
        </ThreeErrorBoundary>
      </div>

      {/* Centered Poster-Grade Hero Typography & CTAs */}
      <motion.div
        style={{ y: titleY, scale: titleScale, opacity: titleOpacity }}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="relative z-[20] mx-auto max-w-4xl px-4 sm:px-6 text-center mt-2 sm:mt-6 lg:mt-10 order-1 lg:order-none"
      >
        {/* Eyebrow with hairline dividers */}
        <div className="inline-flex items-center justify-center gap-3 sm:gap-4 mb-2">
          <span className="hidden sm:block h-px w-12 md:w-16 bg-gradient-to-r from-transparent to-amber-200/90" />
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.28em] text-amber-50/95 drop-shadow-[0_2px_8px_rgba(4,20,64,0.65)]">
            {settings.collegeName} Presents
          </p>
          <span className="hidden sm:block h-px w-12 md:w-16 bg-gradient-to-l from-transparent to-amber-200/90" />
        </div>

        {/* Sculpted 3D Display Festival Title */}
        <h1 className="font-display leading-[0.88] select-none my-1">
          <span className="block text-[4.2rem] sm:text-[6.2rem] md:text-[7.2rem] xl:text-[8.1rem] font-bold hero-title-cream tracking-tight">
            Sankranti
          </span>
          <span className="relative inline-block -mt-3 sm:-mt-5 text-[3.8rem] sm:text-[5.5rem] md:text-[6.3rem] xl:text-[7rem] font-bold italic hero-title-gold pl-6 sm:pl-16">
            Fest
            {/* Signature golden curved swoosh under title */}
            <svg
              viewBox="0 0 360 36"
              aria-hidden="true"
              className="pointer-events-none hidden sm:block absolute -left-24 bottom-1 w-[320px] md:w-[370px] h-8 drop-shadow-[0_4px_12px_rgba(234,88,12,0.55)]"
            >
              <defs>
                <linearGradient id="titleSwoosh" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.95" />
                  <stop offset="50%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#ea580c" stopOpacity="0.2" />
                </linearGradient>
              </defs>
              <path
                d="M8 29 Q98 4 218 8 Q112 16 14 34 Z"
                fill="url(#titleSwoosh)"
              />
            </svg>
          </span>
        </h1>

        {/* Tagline */}
        <p className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold italic text-white drop-shadow-[0_3px_14px_rgba(4,20,64,0.7)] tracking-wide">
          {settings.tagline}
        </p>

        {/* Twin Translucent Glass Info Pills (exact reference layout) */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <div className="inline-flex items-center gap-2.5 rounded-full glass-sky px-4 py-2 text-left">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
              <CalendarDays className="h-[18px] w-[18px]" />
            </span>
            <div className="leading-tight pr-1">
              <p className="text-xs sm:text-sm font-bold text-white">{settings.eventDateLabel || 'Jan 14, 2027'}</p>
              <p className="text-[10px] sm:text-[11px] text-sky-100/90">{settings.eventDayLabel || 'Thursday'}</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2.5 rounded-full glass-sky px-4 py-2 text-left">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
              <MapPin className="h-[18px] w-[18px]" />
            </span>
            <div className="leading-tight pr-1">
              <p className="text-xs sm:text-sm font-bold text-white">{settings.venue}</p>
              <p className="text-[10px] sm:text-[11px] text-sky-100/90">{settings.collegeShort}</p>
            </div>
          </div>
        </div>

        {/* Glowing Golden Register Now CTA + Subtle Explore Link */}
        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => scrollTo('register')}
            className="group inline-flex items-center gap-2.5 rounded-full btn-sankranti-gold px-9 py-3.5 text-base font-extrabold text-slate-950 transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
          >
            <span>Register Now</span>
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => scrollTo('events')}
            className="text-xs sm:text-sm font-semibold text-white/95 hover:text-amber-200 underline underline-offset-4 decoration-amber-300/60 transition-colors drop-shadow"
          >
            Explore Events & Schedule
          </button>
        </div>

        {/* Live Countdown Strip */}
        <div className="mt-5 flex justify-center">
          <CountdownTimer eventDateISO={settings.eventDateISO} />
        </div>
      </motion.div>

      {/* Bottom Mouse-Wheel "Scroll to explore" Indicator (matches reference) */}
      <motion.button
        type="button"
        onClick={() => scrollTo('about')}
        aria-label="Scroll to explore About Sankranti"
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-[20] mx-auto mt-6 lg:mt-10 flex flex-col items-center gap-1.5 text-white/95 hover:text-amber-200 transition-colors drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] order-3"
      >
        <span className="flex h-10 w-6 flex-col items-center justify-center rounded-full border-2 border-white/85 bg-black/20 backdrop-blur-sm">
          <span className="h-2 w-0.5 rounded-full bg-amber-300 mb-0.5" />
          <ChevronDown className="h-3 w-3 text-white" />
        </span>
        <span className="text-[11px] font-semibold tracking-[0.14em] uppercase">Scroll to explore</span>
      </motion.button>
    </section>
  );
}
