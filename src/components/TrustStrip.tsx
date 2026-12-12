'use client';

import { useLanguage } from '@/i18n/LanguageContext';

// Proof / trust strip that sits right after the hero (marketing roadmap:
// Workstream B trust signals + P1 homepage foundation). Every fact here
// mirrors copy that already exists in Services, About, and Contact —
// no invented claims.
export default function TrustStrip() {
  const { t } = useLanguage();

  return (
    <section
      aria-label={t.trust.aria_label}
      className="border-b border-[var(--hairline)]"
    >
      <div className="mx-auto grid w-full max-w-[1600px] grid-cols-2 gap-x-5 gap-y-6 px-6 py-9 sm:grid-cols-2 sm:px-10 lg:px-14 xl:grid-cols-4">
        {t.trust.items.map((item) => (
          <div key={item.value} className="flex flex-col gap-3">
            <p className="font-display text-base sm:text-xl font-medium tracking-[-0.02em] text-[var(--foreground)]">
              {item.value}
            </p>
            <p className="font-mono text-[11px] uppercase leading-[1.7] tracking-[0.08em] text-[var(--foreground)]/65">
              {item.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
