'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { services } from '@/lib/service-index';

export default function TrustStrip() {
  const { locale, prefix } = useLanguage();
  return (
    <nav aria-label={locale === 'ru' ? 'Направления работы' : 'Areas of work'} className="border-b border-[var(--hairline)]">
      <div className="mx-auto grid max-w-[1600px] gap-x-8 divide-y divide-white/15 px-6 py-4 sm:px-10 md:grid-cols-3 md:divide-y-0 lg:px-14">
        {services.map(item => (
          <Link key={item.slug} prefetch={false} href={prefix + '/services/' + item.slug}
            className="flex items-center justify-between gap-2 py-5 font-display text-lg tracking-tight hover:text-[var(--accent)] lg:text-xl">
            {item[locale]} <ArrowUpRight aria-hidden="true" className="size-5 shrink-0 text-[var(--accent)]" />
          </Link>
        ))}
      </div>
    </nav>
  );
}
