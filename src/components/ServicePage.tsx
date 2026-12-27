import { notFound } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import type { Locale } from '@/i18n/LanguageContext';
import en from '@/i18n/en.json';
import ru from '@/i18n/ru.json';
import { services } from '@/lib/service-index';
import { serviceCopy } from '@/lib/service-copy';
import { languages, meta } from '@/lib/marketing';
import { CONTACT_EMAIL, PERSON_NAME, PERSON_NAME_RU, SITE_URL, TELEGRAM_URL, personLd } from '@/lib/seo';
import Navigation from './Navigation';
import Footer from './Footer';
import JsonLd from './JsonLd';
import PortfolioImage from './PortfolioImage';
import ProjectBrief from './ProjectBrief';
import perfume from '../../public/works/parfume-simulation/wide.webp';
import pavilion from '../../public/mockups/cosmos-pavilion.webp';
import cloth from '../../public/works/hoodi-cloth/wide.webp';

const covers = { 'product-cgi': perfume, 'led-visuals': pavilion, 'studio-support': cloth };
function resolve(locale: Locale, slug: string) {
  const service = services.find(s => s.slug === slug);
  if (!service) notFound();
  const copy = serviceCopy[service.slug][locale];
  return { service, copy, cover: covers[service.slug], path: '/services/' + slug };
}

export function serviceMeta(locale: Locale, slug: string) {
  const { copy, cover, path } = resolve(locale, slug);
  return meta(locale, path, copy.title, copy.intro, cover.src);
}

export default function ServicePage({ locale, slug }: { locale: Locale; slug: string }) {
  const { service, copy, cover, path } = resolve(locale, slug);
  const russian = locale === 'ru';
  const dict = russian ? ru : en;
  const prefix = russian ? '/ru' : '';
  const url = languages(path)[locale];
  const telegram = TELEGRAM_URL + '?text=' + encodeURIComponent(copy.draft);
  const mail = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(service[locale]);
  const examples = service.projects.map(id => {
    const project = dict.works.projects.find(p => p.id === id);
    if (!project) throw new Error('Missing service example ' + id);
    return project;
  });
  const label = 'font-mono text-xs uppercase tracking-[.12em] text-[var(--accent)]';
  return (
    <>
      <JsonLd data={[personLd(locale), {
        '@context': 'https://schema.org',
        '@type': 'Service',
        '@id': url + '#service',
        url, name: copy.title, description: copy.intro,
        provider: { '@id': SITE_URL + '/#person' },
        image: new URL(cover.src, SITE_URL).href,
        subjectOf: examples.map(p => ({
          '@type': 'CreativeWork', name: p.title,
          '@id': SITE_URL + prefix + '/works/' + p.id + '#work',
          url: SITE_URL + prefix + '/works/' + p.id,
        })),
      }]} />
      <Navigation rooted />
      <main data-service-id={service.slug} className="mx-auto max-w-[1600px] px-6 pb-20 pt-28 sm:px-10 sm:pt-36 lg:px-14">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className={label}>{russian ? PERSON_NAME_RU : PERSON_NAME} · {russian ? 'Удалённо' : 'Remote'}</p>
            <h1 className="my-6 text-balance font-display text-[clamp(2rem,4.1vw,4.25rem)] font-medium leading-[1.04] tracking-[-0.045em] [overflow-wrap:anywhere]">{copy.title}</h1>
            <p className="max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">{copy.intro}</p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
              <a href={telegram} target="_blank" rel="noreferrer" className="rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-black hover:bg-white">
                {russian ? 'Обсудить в Telegram' : 'Discuss on Telegram'} <ArrowUpRight className="inline size-4" aria-hidden="true" />
              </a>
              <a href="#contact" className="py-3 text-sm underline underline-offset-4 hover:text-[var(--accent)]">{russian ? 'Отправить бриф' : 'Send a brief'} ↓</a>
            </div>
          </div>
          <Link href={prefix + '/works/' + examples[0].id} className="group block" prefetch={false}>
            <PortfolioImage src={cover} alt={copy.alt} loading="eager" fetchPriority="high"
              sizes="(min-width: 1600px) 720px, (min-width: 1024px) 46vw, 100vw" className="aspect-video w-full rounded-sm object-cover" />
            <span className="mt-3 flex items-center justify-between gap-2 text-sm text-white/80 group-hover:text-[var(--accent)]">
              {examples[0].title}{examples[0].client === 'R&D' ? ' · R&D' : (russian ? ' · Макет' : ' · Mockup')}
              <span className="shrink-0">{russian ? 'Смотреть кейс' : 'View case'} <ArrowUpRight className="inline size-4" aria-hidden="true" /></span>
            </span>
          </Link>
        </div>
        <section className="my-16 border-y border-white/20 py-10 sm:my-24">
          <h2 className="mb-8 font-display text-3xl font-medium tracking-tight">{russian ? 'Как пройдёт работа' : 'How we’ll work'}</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {copy.steps.map((step, i) => <li key={step} className="leading-relaxed text-white/80">
              <span className={'mb-3 block ' + label}>0{i + 1}</span>{step}
            </li>)}
          </ol>
        </section>
        <section className="grid gap-6 md:grid-cols-2">
          <h2 className="sr-only">{russian ? 'Примеры работ' : 'Related work'}</h2>
          {examples.map((p, i) => <Link key={p.id} href={prefix + '/works/' + p.id}
            prefetch={false} className="group grid grid-cols-[24%_1fr] items-center gap-5">
            <PortfolioImage src={p.cover} alt="" sizes="(min-width: 768px) 12vw, 22vw" className="aspect-square w-full object-cover" />
            <span><span className="block text-xl font-medium group-hover:text-[var(--accent)]">{p.title} <ArrowUpRight className="inline size-4" aria-hidden="true" /></span>
              <span className="mt-2 block max-w-md text-sm leading-relaxed text-white/70">{copy.examples[i]}</span></span>
          </Link>)}
        </section>
        <section id="contact" className="mt-16 scroll-mt-24 border-t border-white/20 pt-10 sm:mt-24">
          <h2 id="brief-title" className="mb-5 font-display text-3xl font-medium tracking-tight">{russian ? 'Что прислать для оценки' : 'What to send for an estimate'}</h2>
          <p className="max-w-2xl leading-relaxed text-white/80">{copy.request}</p>
          <div className="my-6 flex flex-wrap gap-x-6 text-sm text-[var(--accent)]">
            <a className="py-3 hover:underline" href={telegram} target="_blank" rel="noreferrer">Telegram <ArrowUpRight className="inline size-4" aria-hidden="true" /></a>
            <a className="break-all py-3 hover:underline" href={mail}>{CONTACT_EMAIL} <ArrowUpRight className="inline size-4" aria-hidden="true" /></a>
          </div>
          <ProjectBrief key={service.slug} topic={service[locale]} />
        </section>
      </main>
      <Footer />
    </>
  );
}
