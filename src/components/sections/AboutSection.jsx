import { motion } from 'framer-motion';
import { Sun, Wind, Flame, Flower2 } from 'lucide-react';
import CinematicSection, { ScrollRevealHeader } from '../CinematicSection';

const STORY_PILLARS = [
  {
    icon: Sun,
    title: 'Uttarayan — The Solar Shift',
    caption: 'Marking the sun’s auspicious northward journey into Makara, welcoming longer sunlit days and fresh renewal.',
    color: 'from-amber-400 to-orange-500',
  },
  {
    icon: Wind,
    title: 'Why We Fly Kites',
    caption: 'Traditional winter kite-flying invites everyone outdoors to soak in morning vitamin-D sunlight, gratitude, and joy.',
    color: 'from-sky-400 to-blue-600',
  },
  {
    icon: Flower2,
    title: 'Muggulu & Harvest Art',
    caption: 'Sweeping geometric rangoli patterns drawn with rice flour adorn entrances alongside golden marigolds and sugarcane.',
    color: 'from-rose-400 to-orange-500',
  },
  {
    icon: Flame,
    title: 'Bhogi, Tilgul & Togetherness',
    caption: 'Bonfires, sweet sesame-jaggery tilgul, and shared pongal dishes bring communities together in warmth and harmony.',
    color: 'from-emerald-400 to-teal-600',
  },
];

export default function AboutSection({ reducedMotion = false }) {
  return (
    <CinematicSection
      id="about"
      reducedMotion={reducedMotion}
      className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <ScrollRevealHeader
          badge="Cultural Story"
          title="The Spirit of Sankranti"
          subtitle="India’s timeless harvest festival celebrates abundance, clear blue winter breezes, and the enduring bond between nature and campus community."
        />

        {/* Visual Storytelling Feature Split */}
        <div className="grid lg:grid-cols-[1.08fr_1fr] gap-8 items-stretch">
          {/* Photorealistic Courtyard Visual Card */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65 }}
            className="glass-panel rounded-3xl overflow-hidden flex flex-col justify-between group"
          >
            <div className="relative h-64 sm:h-80 overflow-hidden">
              <img
                src="/assets/about-sankranti-courtyard.jpg"
                alt="Traditional Makar Sankranti courtyard with boiling terracotta Pongal pot, colorful muggulu rangoli, marigolds, brass diyas, and sugarcane"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#041d52]/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#041d52]/78 backdrop-blur-md px-3.5 py-1 text-xs font-semibold text-amber-200 border border-white/25">
                  Harvest · Muggulu · Harmony
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                One Festival, A Hundred Vibrant Skies
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                Known as <span className="font-semibold text-orange-700">Sankranti</span> in Andhra & Telangana,{' '}
                <span className="font-semibold text-orange-700">Uttarayan</span> in Gujarat,{' '}
                <span className="font-semibold text-orange-700">Pongal</span> in Tamil Nadu, and{' '}
                <span className="font-semibold text-orange-700">Lohri</span> across the north — the season unites India under one sunlit horizon.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                {[
                  ['Jan 14', 'Auspicious Day'],
                  ['1', 'Flagship Event'],
                  ['100%', 'Eco Cotton Thread'],
                ].map(([stat, label]) => (
                  <div key={stat} className="rounded-2xl bg-gradient-to-b from-amber-50 to-orange-50 border border-amber-200/80 px-3 py-3">
                    <div className="text-lg sm:text-xl font-extrabold text-orange-600">{stat}</div>
                    <div className="text-[11px] font-medium text-slate-600 mt-0.5">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* 4 Visual Pillar Cards */}
          <div className="grid sm:grid-cols-2 gap-5">
            {STORY_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: idx * 0.08 }}
                  whileHover={{ y: -6 }}
                  className="glass-panel rounded-3xl p-6 flex flex-col justify-between transition-shadow hover:shadow-2xl border border-white/75"
                >
                  <div>
                    <span
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${pillar.color} text-white shadow-lg mb-4`}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <h4 className="text-lg font-bold text-slate-900 leading-snug">
                      {pillar.title}
                    </h4>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {pillar.caption}
                    </p>
                  </div>
                  <div className="mt-5 h-1 w-14 rounded-full bg-gradient-to-r from-[#0b56cf] via-amber-400 to-orange-500" />
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </CinematicSection>
  );
}
