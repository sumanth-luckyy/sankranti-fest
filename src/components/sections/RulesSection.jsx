import { motion } from 'framer-motion';
import { ClipboardCheck, ShieldAlert, HeartHandshake, Info, CheckCircle2 } from 'lucide-react';
import { RULE_CATEGORIES } from '../../config/festivalDefaults';
import CinematicSection, { ScrollRevealHeader } from '../CinematicSection';

const ICON_MAP = {
  participation: ClipboardCheck,
  safety: ShieldAlert,
  guidelines: HeartHandshake,
  important: Info,
};

export default function RulesSection({ reducedMotion = false }) {
  return (
    <CinematicSection
      id="rules"
      reducedMotion={reducedMotion}
      className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        <ScrollRevealHeader
          badge="Safety First"
          title="Rules & Guidelines"
          subtitle="Keep our skies safe for students, birds, and the campus community by following these simple festival standards."
        />

        <div className="grid md:grid-cols-2 gap-6 sm:gap-7">
          {RULE_CATEGORIES.map((category, idx) => {
            const Icon = ICON_MAP[category.id] || Info;
            return (
              <motion.div
                key={category.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: idx * 0.08 }}
                className="glass-panel rounded-3xl p-6 sm:p-8 flex flex-col"
              >
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${category.color} text-white shadow-lg`}
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-orange-600">
                        {category.badge}
                      </span>
                      <h3 className="text-xl font-bold text-slate-900 leading-tight">
                        {category.title}
                      </h3>
                    </div>
                  </div>
                </div>

                <ul className="space-y-3.5 flex-1">
                  {category.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                      <CheckCircle2 className="h-[18px] w-[18px] mt-0.5 text-emerald-600 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>

        {/* Highlight Safety Notice Banner */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="mt-8 rounded-2xl bg-[#0c2340]/80 backdrop-blur-xl border border-amber-300/35 px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 text-white shadow-xl"
        >
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <p className="text-sm text-amber-50 leading-relaxed">
            <strong className="text-amber-300">Zero-Tolerance Policy:</strong> Glass-coated, nylon, or synthetic “Chinese manja” is strictly banned on campus grounds to safeguard students and wildlife. Only eco-friendly cotton thread is permitted.
          </p>
        </motion.div>
      </div>
    </CinematicSection>
  );
}
