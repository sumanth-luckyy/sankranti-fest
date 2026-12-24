import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Clock, UserCheck, ExternalLink, Instagram, Youtube, Globe, Shield } from 'lucide-react';
import CinematicSection, { ScrollRevealHeader } from '../CinematicSection';

export default function ContactSection({ settings, reducedMotion = false }) {
  const email = settings?.email || settings?.contactEmail || '';
  const primaryPhone = settings?.primaryPhone || settings?.contactPhone || '';
  const secondaryPhone = settings?.secondaryPhone || settings?.altPhone || '';
  const contactPerson = settings?.contactPerson || settings?.facultyCoordinator || '';
  const address = settings?.address || `${settings?.venue || ''}${settings?.city ? `, ${settings.city}` : ''}`.trim();
  const instagramUrl = settings?.instagramUrl || settings?.social?.instagram || '';
  const youtubeUrl = settings?.youtubeUrl || settings?.social?.youtube || '';
  const otherSocialUrl = settings?.otherSocialUrl || settings?.social?.twitter || '';
  const otherSocialLabel = settings?.otherSocialLabel || 'Social Link';

  const hasSocial = Boolean(instagramUrl || youtubeUrl || otherSocialUrl);

  return (
    <CinematicSection
      id="contact"
      reducedMotion={reducedMotion}
      className="pt-24 pb-12 px-4 sm:px-6 lg:px-8 text-white"
    >
      <footer>
        <div className="mx-auto max-w-7xl">
          <ScrollRevealHeader
            badge="Get In Touch"
            title="Contact & Venue"
            subtitle="All contact details below are managed live by the festival organizing team."
          />

          <div className="grid md:grid-cols-3 gap-6">
            {/* Organizer Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="glass-dark rounded-3xl p-6 sm:p-7"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 text-slate-950 mb-4">
                <UserCheck className="h-5 w-5" />
              </span>
              <h3 className="text-lg font-bold text-white">Event Organizers</h3>
              {settings?.organizerName ? (
                <p className="mt-1 text-sm text-amber-200/90 font-medium">{settings.organizerName}</p>
              ) : (
                <p className="mt-1 text-xs text-slate-400">Organizer details can be added in Admin Settings.</p>
              )}
              <div className="mt-4 space-y-2.5 text-sm text-slate-200">
                {settings?.collegeName && (
                  <p>
                    <span className="text-slate-400 text-xs block">College</span>
                    {settings.collegeName}
                  </p>
                )}
                {contactPerson && (
                  <p>
                    <span className="text-slate-400 text-xs block">Contact Person</span>
                    {contactPerson}
                  </p>
                )}
              </div>
            </motion.div>

            {/* Direct Contact Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="glass-dark rounded-3xl p-6 sm:p-7"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 text-white mb-4">
                <Phone className="h-5 w-5" />
              </span>
              <h3 className="text-lg font-bold text-white">Reach Us</h3>
              <div className="mt-4 space-y-3 text-sm text-slate-200">
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="flex items-center gap-2.5 hover:text-amber-300 transition-colors break-all"
                  >
                    <Mail className="h-4 w-4 text-amber-300 shrink-0" />
                    {email}
                  </a>
                )}
                {primaryPhone && (
                  <a
                    href={`tel:${primaryPhone.replace(/[^\d+]/g, '')}`}
                    className="flex items-center gap-2.5 hover:text-amber-300 transition-colors"
                  >
                    <Phone className="h-4 w-4 text-amber-300 shrink-0" />
                    {primaryPhone}
                  </a>
                )}
                {secondaryPhone && (
                  <a
                    href={`tel:${secondaryPhone.replace(/[^\d+]/g, '')}`}
                    className="flex items-center gap-2.5 hover:text-amber-300 transition-colors"
                  >
                    <Phone className="h-4 w-4 text-amber-300/70 shrink-0" />
                    {secondaryPhone}
                  </a>
                )}
                {settings?.officeHours && (
                  <p className="flex items-center gap-2.5 text-slate-300">
                    <Clock className="h-4 w-4 text-amber-300 shrink-0" />
                    {settings.officeHours}
                  </p>
                )}
                {!email && !primaryPhone && !secondaryPhone && (
                  <p className="text-xs text-slate-400">
                    Contact phone and email will appear here once updated in Admin → Contact Settings.
                  </p>
                )}
              </div>
            </motion.div>

            {/* Location & Social Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.16 }}
              className="glass-dark rounded-3xl p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 mb-4">
                  <MapPin className="h-5 w-5" />
                </span>
                <h3 className="text-lg font-bold text-white">Campus Location</h3>
                {settings?.collegeName && (
                  <p className="mt-2 text-sm font-medium text-amber-100">{settings.collegeName}</p>
                )}
                {address && <p className="mt-1 text-sm text-slate-300">{address}</p>}
                {settings?.mapUrl && (
                  <a
                    href={settings.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 transition-colors"
                  >
                    Open in Google Maps
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              {hasSocial && (
                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  {instagramUrl && (
                    <a
                      href={instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram"
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-white transition-colors"
                    >
                      <Instagram className="h-[18px] w-[18px]" />
                    </a>
                  )}
                  {youtubeUrl && (
                    <a
                      href={youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="YouTube"
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-white transition-colors"
                    >
                      <Youtube className="h-[18px] w-[18px]" />
                    </a>
                  )}
                  {otherSocialUrl && (
                    <a
                      href={otherSocialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={otherSocialLabel}
                      title={otherSocialLabel}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/10 hover:bg-amber-400 hover:text-slate-950 px-3 text-xs font-semibold text-white transition-colors"
                    >
                      <Globe className="h-4 w-4" />
                      {otherSocialLabel}
                    </a>
                  )}
                </div>
              )}
            </motion.div>
          </div>

          {/* Footer Bar */}
          <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-200/85">
            <p>
              © {settings?.edition || '2027'} {settings?.festivalName || 'Sankranti Fest'}
              {settings?.collegeName ? ` · ${settings.collegeName}` : ''}
              {email ? ` · ${email}` : ''}
            </p>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-amber-200 transition-colors"
            >
              <Shield className="h-3.5 w-3.5" />
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </CinematicSection>
  );
}
