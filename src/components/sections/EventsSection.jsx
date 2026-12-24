import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, Users, ArrowRight, Sparkles, Wind } from 'lucide-react';
import EventArtwork from '../EventArtwork';
import CinematicSection, { ScrollRevealHeader } from '../CinematicSection';
import { formatEventDisplayDate } from '../../config/festivalDefaults';

export default function EventsSection({ events, settings, onSelectEvent, reducedMotion = false }) {
  // Always display strictly Kite Flying as the single festival event
  const event = events.find((e) => e.id === 'kite-flying') || events[0];
  if (!event) return null;

  const displayDate = settings?.eventDate
    ? formatEventDisplayDate(settings.eventDate, settings.eventTime)
    : { dateLabel: event.date || 'Date TBA', dayLabel: '' };

  const handleRegister = () => {
    onSelectEvent?.(event.id);
    const el = document.getElementById('register');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <CinematicSection
      id="events"
      reducedMotion={reducedMotion}
      className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <ScrollRevealHeader
          badge="Flagship Celebration"
          title="Kite Flying"
          subtitle="Our signature Sankranti Fest event — gather beneath the royal-blue winter sky for an eco-friendly kite-flying celebration."
        />

        {/* Premium Single-Event Editorial Spotlight Card */}
        <motion.article
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="group glass-panel rounded-[2.2rem] overflow-hidden grid lg:grid-cols-[1.15fr_1fr] border border-white/80 shadow-[0_24px_64px_rgba(4,20,64,0.28)]"
        >
          {/* High-Res Visual Header */}
          <div className="relative min-h-[280px] sm:min-h-[380px] lg:min-h-[460px] overflow-hidden">
            {event.image ? (
              <img
                src={event.image}
                alt="Kite Flying at Sankranti Fest"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
              />
            ) : (
              <EventArtwork type="kite-battle" className="w-full h-full" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#041d52]/80 via-[#041d52]/15 to-transparent" />

            <div className="absolute top-5 left-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-400 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg">
                <Sparkles className="h-3.5 w-3.5" />
                {event.category || 'Flagship Event'}
              </span>
            </div>

            <div className="absolute bottom-5 left-5 right-5 text-white">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/18 backdrop-blur-md border border-white/30 px-3.5 py-1 text-xs font-semibold text-amber-100 mb-2">
                <Wind className="h-3.5 w-3.5 text-amber-300" />
                Eco-Friendly Cotton Thread Only
              </div>
              <h3 className="font-display text-4xl sm:text-5xl font-bold drop-shadow-[0_3px_14px_rgba(0,0,0,0.65)]">
                {event.name}
              </h3>
            </div>
          </div>

          {/* Rich Content Side */}
          <div className="p-7 sm:p-10 flex flex-col justify-between bg-gradient-to-b from-[#fffdf7]/96 to-[#fff7e8]/96">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-600 mb-2">
                Main Festival Event
              </p>
              <h4 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                Soar Together Under One Golden Sky
              </h4>
              <p className="mt-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                {event.description}
              </p>

              {/* Highlight Chips */}
              {Array.isArray(event.highlights) && event.highlights.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {event.highlights.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1.5 text-xs font-semibold text-amber-900"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                      {item}
                    </span>
                  ))}
                </div>
              )}

              {/* Live Admin-Synced Schedule Strip */}
              <div className="mt-7 grid sm:grid-cols-2 gap-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-xs font-medium text-slate-700">
                <div className="flex items-start gap-2.5">
                  <Calendar className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">Date</span>
                    <span className="text-slate-900 font-semibold">
                      {displayDate.dateLabel}
                      {displayDate.dayLabel ? ` (${displayDate.dayLabel})` : ''}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">Start Time (IST)</span>
                    <span className="text-slate-900 font-semibold">
                      {settings?.eventTime ? `${settings.eventTime} IST` : event.time || 'To be announced'}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">Venue</span>
                    <span className="text-slate-900 font-semibold">{settings?.venue || event.venue}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold">Participation</span>
                    <span className="text-slate-900 font-semibold">{event.participation}</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRegister}
              className="mt-7 w-full inline-flex items-center justify-center gap-2 rounded-full btn-sankranti-gold px-6 py-4 text-base font-extrabold text-slate-950 transition-all hover:-translate-y-0.5"
            >
              <span>Register for Kite Flying</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </motion.article>
      </div>
    </CinematicSection>
  );
}
