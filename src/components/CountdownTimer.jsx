import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

function getTimeLeft(targetISO) {
  const target = new Date(targetISO).getTime();
  const now = Date.now();
  if (Number.isNaN(target) || target <= now) {
    return { started: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const diff = target - now;
  return {
    started: false,
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function TimeUnit({ value, label }) {
  const formatted = String(value).padStart(2, '0');
  return (
    <div className="flex flex-col items-center rounded-2xl glass-sky px-3 py-1.5 sm:px-3.5 sm:py-2 min-w-[58px] sm:min-w-[68px]">
      <div className="relative h-6 sm:h-7 overflow-hidden flex items-center justify-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={formatted}
            initial={{ y: -14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 14, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="text-lg sm:text-xl font-extrabold tabular-nums text-amber-200 drop-shadow"
          >
            {formatted}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.16em] text-white/90">
        {label}
      </span>
    </div>
  );
}

export default function CountdownTimer({ eventDateISO }) {
  const [timeLeft, setTimeLeft] = useState(() => getTimeLeft(eventDateISO));

  useEffect(() => {
    setTimeLeft(getTimeLeft(eventDateISO));
    const id = setInterval(() => {
      setTimeLeft(getTimeLeft(eventDateISO));
    }, 1000);
    return () => clearInterval(id);
  }, [eventDateISO]);

  if (timeLeft.started) {
    return (
      <div className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400/90 to-orange-500/90 px-5 py-3 text-slate-950 font-bold shadow-xl">
        <Sparkles className="h-5 w-5" />
        <span>The Sankranti skies are live! Festival has begun.</span>
      </div>
    );
  }

  return (
    <div aria-label="Countdown to Sankranti Kite Festival" className="inline-flex flex-wrap items-center gap-2.5 sm:gap-3">
      <TimeUnit value={timeLeft.days} label="Days" />
      <TimeUnit value={timeLeft.hours} label="Hours" />
      <TimeUnit value={timeLeft.minutes} label="Mins" />
      <TimeUnit value={timeLeft.seconds} label="Secs" />
    </div>
  );
}
