'use client';

import { useEffect } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { track } from '@/lib/conversions';
import ProjectBrief from './ProjectBrief';
import ScheduleCalendar from './ScheduleCalendar';
import CallRequest from './CallRequest';

export default function ArtistContact() {
  const { locale, t } = useLanguage();
  const ru = locale === 'ru';
  const { info, actions, form } = t.contact;

  useEffect(() => {
    function expand(hash: string) {
      if (hash !== '#schedule' && hash !== '#brief') return;
      const target = document.getElementById(hash.slice(1));
      const parent = target?.closest('details');
      if (!parent) return;
      parent.open = true;
      parent.scrollIntoView({ block: 'start' });
    }
    function followHash() { expand(location.hash); }
    function onClick(event: MouseEvent) {
      if (event.target instanceof Element && !event.metaKey && !event.ctrlKey) {
        expand(event.target.closest('a')?.getAttribute('href') ?? '');
      }
    }
    followHash();
    window.addEventListener('hashchange', followHash);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('hashchange', followHash);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  return (
    <section id="contact" className="ae-inbox ae-wrap" aria-labelledby="contact-title">
      <span className="ae-index">{info.location}</span>
      <h2 id="contact-title">{ru ? 'Есть ' : 'Have a '}<em>{ru ? 'идея?' : 'project?'}</em></h2>
      <div className="ae-links">
        <a className="ae-under" href={'mailto:' + info.email}>{info.email} <ArrowUpRight size={21} /></a>
        <a className="ae-under" href={'https://t.me/' + info.telegram.slice(1)} target="_blank" rel="noreferrer">Telegram <ArrowUpRight size={21} /></a>
      </div>
      <details>
        <summary id="brief-title">{form.title} <Plus strokeWidth={1.25} /></summary>
        <ProjectBrief />
      </details>
      <details>
        <summary onClick={e => { if (!e.currentTarget.closest('details')?.open) track('schedule_click'); }}>{actions.call.title} <Plus strokeWidth={1.25} /></summary>
        <ScheduleCalendar />
        <CallRequest />
      </details>
    </section>
  );
}
