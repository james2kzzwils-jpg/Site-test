import { getStoredConsent } from '@/components/CookieConsent';

export const GA_ID = 'G-K20V70P4GC';
export const YM_ID = 109902116;

type Conversion = 'brief_start' | 'generate_lead' | 'telegram_click' | 'email_click' |
  'calendly_click' | 'project_view' | 'service_open' | 'showreel_start' | 'showreel_90';

export function track(event: Conversion) {
  if (getStoredConsent() !== 'accepted') return;
  const browser = window as Window & {
    gtag?: (...args: unknown[]) => void;
    ym?: (...args: unknown[]) => void;
  };
  // Only a fixed event name and locale. Never pass form values or link destinations.
  const fields = { site_language: document.documentElement.lang };
  try { browser.gtag?.('event', event, fields); } catch { /* optional */ }
  try { browser.ym?.(YM_ID, 'reachGoal', event, fields); } catch { /* optional */ }
}
