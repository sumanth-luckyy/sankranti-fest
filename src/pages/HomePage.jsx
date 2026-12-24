import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useScroll, useMotionValueEvent } from 'framer-motion';
import { DEFAULT_EVENTS, DEFAULT_FESTIVAL_SETTINGS } from '../config/festivalDefaults';
import { fetchEvents, subscribeFestivalSettings } from '../lib/firestoreService';
import { useDeviceProfile } from '../lib/deviceProfile';
import LoadingScreen from '../components/LoadingScreen';
import AtmosphereSky from '../components/AtmosphereSky';
import LightweightKiteFallback from '../components/LightweightKiteFallback';
import ThreeErrorBoundary from '../components/ThreeErrorBoundary';
import Navbar from '../components/Navbar';
import CustomCursor from '../components/CustomCursor';
import ScrollProgressRail from '../components/ScrollProgressRail';
import HeroSection from '../components/sections/HeroSection';
import AboutSection from '../components/sections/AboutSection';
import EventsSection from '../components/sections/EventsSection';
import RulesSection from '../components/sections/RulesSection';
import RegistrationSection from '../components/sections/RegistrationSection';
import ContactSection from '../components/sections/ContactSection';

const ScrollKiteCanvas = lazy(() => import('../components/ScrollKiteCanvas'));

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(DEFAULT_FESTIVAL_SETTINGS);
  const [events, setEvents] = useState(DEFAULT_EVENTS);
  const [preselectedEventId, setPreselectedEventId] = useState(DEFAULT_EVENTS[0].id);

  const device = useDeviceProfile();
  const useLightweightKite = !device.webglSupported || device.reducedMotion;

  // Continuous page scroll progress shared via mutable ref (zero re-renders during scroll!)
  const { scrollYProgress } = useScroll();
  const scrollProgressRef = useRef(0);
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    scrollProgressRef.current = latest;
  });

  useEffect(() => {
    let active = true;
    const minTimer = setTimeout(() => {
      if (active) setLoading(false);
    }, 650);

    // Live subscription so admin updates to countdown & contact reflect instantly without redeploy
    const unsubSettings = subscribeFestivalSettings((cfg) => {
      if (active) setSettings(cfg);
    });

    fetchEvents({ includeInactive: false })
      .then((evs) => {
        if (!active) return;
        const kiteOnly = evs.filter((e) => e.id === 'kite-flying');
        const finalEvents = kiteOnly.length > 0 ? kiteOnly : DEFAULT_EVENTS;
        setEvents(finalEvents);
        setPreselectedEventId(finalEvents[0].id);
      })
      .catch(() => {});

    return () => {
      active = false;
      clearTimeout(minTimer);
      unsubSettings?.();
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip">
      {/* Loading Screen */}
      <LoadingScreen
        visible={loading}
        festivalName={settings.festivalName}
        edition={settings.edition}
      />

      {/* Desktop Custom Kite Cursor */}
      <CustomCursor enabled={!device.isTouch && !device.reducedMotion} />

      {/* Scroll-linked dynamic Sankranti sky atmosphere */}
      <AtmosphereSky
        scrollYProgress={scrollYProgress}
        reducedMotion={device.reducedMotion}
      />

      {/* Continuous Scroll-Based 3D Flying Kites across all 6 sections */}
      {useLightweightKite ? (
        <LightweightKiteFallback
          scrollYProgress={scrollYProgress}
          reducedMotion={device.reducedMotion}
        />
      ) : (
        <ThreeErrorBoundary
          fallback={
            <LightweightKiteFallback
              scrollYProgress={scrollYProgress}
              reducedMotion={device.reducedMotion}
            />
          }
        >
          <Suspense fallback={null}>
            <ScrollKiteCanvas
              scrollProgressRef={scrollProgressRef}
              isMobile={device.isMobile}
              lowPower={device.lowPower}
            />
          </Suspense>
        </ThreeErrorBoundary>
      )}

      {/* Navigation Bar */}
      <Navbar
        festivalName={settings.festivalName}
        subtitle={settings.subtitle}
      />

      {/* Continuous Scroll Altitude Rail (Desktop) */}
      {!device.reducedMotion && <ScrollProgressRail scrollYProgress={scrollYProgress} />}

      {/* Seamless 6-Section Single Page Experience */}
      <main className="relative z-10">
        <HeroSection
          settings={settings}
          useLightweightKite={useLightweightKite}
          scrollYProgress={scrollYProgress}
        />
        <AboutSection reducedMotion={device.reducedMotion} />
        <EventsSection
          events={events}
          settings={settings}
          onSelectEvent={setPreselectedEventId}
          reducedMotion={device.reducedMotion}
        />
        <RulesSection reducedMotion={device.reducedMotion} />
        <RegistrationSection
          events={events}
          settings={settings}
          preselectedEventId={preselectedEventId}
          reducedMotion={device.reducedMotion}
        />
      </main>

      <ContactSection settings={settings} reducedMotion={device.reducedMotion} />
    </div>
  );
}
