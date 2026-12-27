'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { getStoredConsent } from './CookieConsent';
import { GA_ID, YM_ID, track } from '@/lib/conversions';

let initialized = false;
let enabled = false;

function syncConsent() {
  const allowed = getStoredConsent() === 'accepted';
  if (enabled === allowed) return;
  enabled = allowed;
  Object.assign(window, { ['ga-disable-' + GA_ID]: !allowed });
  const api = window as Window & { ym?: (...args: unknown[]) => void };
  if (!allowed) {
    api.ym?.(YM_ID, 'destruct');
    return;
  }
  if (!initialized) {
    initialized = true;
    // ── Google Analytics 4 ────────────────────────────────────────
    const gaScript = document.createElement('script');
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    gaScript.async = true;
    document.head.appendChild(gaScript);

    const gaInline = document.createElement('script');
    gaInline.textContent = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${GA_ID}', {allow_google_signals:false, allow_ad_personalization_signals:false});
    `;
    document.head.appendChild(gaInline);

    // ── Yandex Metrika ────────────────────────────────────────────
    const ymInline = document.createElement('script');
    ymInline.textContent = `
      (function(m,e,t,r,i,k,a){
        m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
        m[i].l=1*new Date();
        for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}
        k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
      })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js?id=${YM_ID}', 'ym');

    `;
    document.head.appendChild(ymInline);
  }
  api.ym?.(YM_ID, 'init', {
    clickmap: false, trackLinks: false, accurateTrackBounce: true, webvisor: false,
  });
}

export default function ConsentAnalytics() {
  const path = usePathname();
  useEffect(() => {
    function click(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest('a');
      if (link?.origin === location.origin && link.hash === '#contact') track('contact_click');
      if (link?.origin === location.origin && link.hash === '#schedule') track('schedule_click');
      if (link?.protocol === 'mailto:') track('email_click');
      if (link?.hostname === 't.me') track('telegram_click');
    }
    syncConsent();
    document.addEventListener('click', click, true);
    const events = ['storage', 'consent-changed', 'reset-consent', 'pageshow'];
    events.forEach(name => window.addEventListener(name, syncConsent));
    return () => {
      document.removeEventListener('click', click, true);
      events.forEach(name => window.removeEventListener(name, syncConsent));
    };
  }, []);

  useEffect(() => {
    // A first-time visitor may accept after the route has mounted.
    let counted = false;
    function pageView() {
      if (counted || getStoredConsent() !== 'accepted') return;
      counted = true;
      if (/^\/(ru\/)?works\//.test(path)) track('project_view');
      if (/^\/(ru\/)?services\//.test(path)) track('service_view');
    }
    pageView();
    window.addEventListener('consent-changed', pageView);
    return () => window.removeEventListener('consent-changed', pageView);
  }, [path]);
  return null;
}
