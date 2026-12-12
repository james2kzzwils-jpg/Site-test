'use client';

import Navigation from '@/components/Navigation';
import Hero from '@/components/Hero';
import Works from '@/components/Works';
import Services from '@/components/Services';
import Shop from '@/components/Shop';
import About from '@/components/About';
import Faq from '@/components/Faq';
import Contact from '@/components/Contact';
import ScheduleCalendar from '@/components/ScheduleCalendar';
import ScrollToTop from '@/components/ScrollToTop';
import Footer from '@/components/Footer';
import TrustStrip from './TrustStrip';
import AmbientMoments from '@/components/AmbientMoments';
import { SHOW_SHOP } from '@/lib/features';

export default function HomePage() {
  return (
    <>
      <Navigation />
      <main className="bg-[var(--background)]">
        <Hero />

        <TrustStrip />
        <Works />
        <Services />
        {SHOW_SHOP && <Shop />}
        <About />
        <ScheduleCalendar />
        <Faq />
        <Contact />
        <Footer />
      </main>
      {/* Rare decorative micro-events (comets / hopping ball / ◆ burst)
          that play while scrolling below the hero. */}
      <AmbientMoments />
      {/* Cinematic film grain — subtle animated texture over the whole
          site (certus-style premium finish). */}
      <div className="grain-overlay" aria-hidden="true" />
      <ScrollToTop />
    </>
  );
}
