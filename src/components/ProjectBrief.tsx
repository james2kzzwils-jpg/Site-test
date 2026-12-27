'use client';

import { track } from '@/lib/conversions';

import { useRef, useState, type FormEvent } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';

const field = 'mt-2 w-full min-w-0 rounded-sm border border-white/25 bg-black/30 px-4 py-3 text-base text-white placeholder:text-white/40 focus:border-[var(--accent)] focus:outline-none';

export default function ProjectBrief({ topic }: { topic?: string }) {
  const { t, prefix } = useLanguage();
  const started = useRef(false);
  const copy = t.contact.form;
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error' | 'rate_limited' | 'validation'>('idle');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === 'sending') return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const read = (name: string) => String(values.get(name) ?? '').trim();
    if (!read('name') || !read('message')) return setState('validation');
    const referral = new URLSearchParams(window.location.search).get('ref') ?? '';
    const message = [
      read('message'),
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(referral) && 'Referral · ' + referral,
      read('budget') && copy.budget + ' — ' + read('budget'),
      read('deadline') && copy.deadline + ' — ' + read('deadline'),
    ].filter(Boolean).join('\n\n');
    setState('sending');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: read('name'), email: read('email'), project_type: read('project_type'), message }),
        signal: AbortSignal.timeout(20000),
      });
      if (response.status === 429) return setState('rate_limited');
      if (response.status === 400) return setState('validation');
      const result = await response.json();
      if (!response.ok || !result.persisted) return setState('error');
      track('generate_lead');
      started.current = false;
      form.reset();
      setState('sent');
    } catch {
      setState('error');
    }
  }

  const failed = state === 'error' || state === 'validation' || state === 'rate_limited';
  return (
    <form id="brief" method="post" action="/api/contact" onChange={() => {
      if (!started.current) track('brief_start');
      started.current = true;
    }} onSubmit={submit} aria-labelledby="brief-title" className="scroll-mt-40 pb-10 pt-2 lg:grid lg:grid-cols-[1fr_1.6fr] lg:gap-16">
      <div className="mb-8">
        <p className="max-w-sm text-base leading-relaxed text-white/65">{copy.intro}</p>
        <noscript>
          <a className="break-all text-[var(--accent)] underline" href={'mailto:' + t.contact.info.email}>{t.contact.info.email}</a>
        </noscript>
        <a href={topic ? (prefix || "/") + "#schedule" : "#schedule"} className="mt-3 inline-block py-3 text-[var(--accent)] hover:underline">
          {t.contact.actions.call.title} ↗
        </a>
      </div>
      {state === 'sent' ? (
        <div role="status">
          <p className="text-xl text-[var(--accent)]">{copy.sent}</p>
          <button type="button" className="mt-5 underline underline-offset-4" onClick={() => setState('idle')}>{copy.again}</button>
        </div>
      ) : (
        <fieldset disabled={state === 'sending'} className="min-w-0 space-y-6 text-sm disabled:opacity-70">
          {topic ? <input type="hidden" name="project_type" value={topic} /> : (
            <fieldset className="min-w-0">
              <legend className="mb-3">{copy.project_type}</legend>
              <div className="flex flex-wrap gap-2">
                {[...t.services.items.map(s => s.title), copy.project_types.other].map((label, i) => (
                  <label key={i} className="cursor-pointer">
                    <input type="radio" className="peer sr-only" name="project_type" value={label} defaultChecked={i === t.services.items.length} />
                    <span className="block rounded-full border border-white/25 px-4 py-3 peer-checked:border-[var(--accent)] peer-checked:text-[var(--accent)] peer-focus-visible:ring-2">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <label className="block">{copy.message} *
            <textarea name="message" required maxLength={4400} rows={4} className={field} placeholder={copy.hint} />
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label>{copy.budget}<input name="budget" maxLength={100} className={field} placeholder={copy.optional} /></label>
            <label>{copy.deadline}<input name="deadline" maxLength={100} className={field} placeholder={copy.optional} /></label>
            <label>{copy.name} *<input name="name" autoComplete="name" required maxLength={120} className={field} /></label>
            <label>{copy.email} *<input name="email" type="email" autoComplete="email" required maxLength={254} className={field} /></label>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="submit" className="rounded-full bg-[var(--accent)] px-7 py-4 font-medium text-black hover:bg-white">
              {state === 'sending' ? copy.sending : copy.send + ' →'}
            </button>
            <a href={`${prefix}/privacy`} target="_blank" rel="noopener" className="text-white/65 underline underline-offset-4">{t.footer.privacy}</a>
          </div>
          {failed && <p role="alert" className="break-words text-amber-200">{copy[state]} <a className="underline" href={`mailto:${t.contact.info.email}`}>{t.contact.info.email}</a></p>}
        </fieldset>
      )}
    </form>
  );
}
