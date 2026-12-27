import { getStoredConsent } from '@/components/CookieConsent';

export const GA_ID = 'G-K20V70P4GC';
export const YM_ID = 109902116;

type Conversion = 'service_view' | 'contact_click' | 'brief_start' | 'generate_lead' | 'telegram_click' | 'email_click' |
  'schedule_click' | 'calendly_click' | 'project_view' | 'service_open' | 'showreel_start' | 'showreel_90';

export function track(event: Conversion) {
  if (getStoredConsent() !== 'accepted') return;
  const browser = window as Window & {
    gtag?: (...args: unknown[]) => void;
    ym?: (...args: unknown[]) => void;
  };
  // Use the published project ID, never the URL, query string or form values.
  const project = document.querySelector<HTMLElement>('main[data-project-id]')?.dataset.projectId;
  const service = document.querySelector<HTMLElement>('main[data-service-id]')?.dataset.serviceId;
  const fields = {
    site_language: document.documentElement.lang,
    ...(service ? { service_id: service } : {}),
    ...(project ? { project_id: project } : {}),
  };
  try { browser.gtag?.('event', event, fields); } catch { /* optional */ }
  try { browser.ym?.(YM_ID, 'reachGoal', event, fields); } catch { /* optional */ }
}
