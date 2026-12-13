'use client';

import { useLanguage } from '@/i18n/LanguageContext';

// Telegram opens a draft. Only the visitor can send it.
export default function CallRequest({ evening = false }: { evening?: boolean }) {
  const { t } = useLanguage();
  const account = t.contact.info.telegram.replace(/^@/, '');
  const draft = encodeURIComponent(evening ? t.schedule.eveningDraft : t.contact.actions.call.draft);
  return (
    <a href={`https://t.me/${account}?text=${draft}`} target="_blank" rel="noopener noreferrer"
      data-cursor="hover" className="inline-block py-3 text-base text-[var(--accent)] underline underline-offset-4 hover:text-white">
      {evening ? t.schedule.eveningRequest : t.contact.actions.call.request}
    </a>
  );
}
