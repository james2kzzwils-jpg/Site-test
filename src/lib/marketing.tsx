import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import en from '@/i18n/en.json';
import ru from '@/i18n/ru.json';
import type { Locale } from '@/i18n/LanguageContext';
import HomePage from '@/components/HomePage';
import JsonLd from '@/components/JsonLd';
import ProjectDetail from '@/components/ProjectDetail';
import { portfolioLd, breadcrumbLd, creativeWorkLd, faqLd, personLd, professionalServiceLd, websiteLd, SITE_NAME, SITE_URL } from './seo';

const copy = { en, ru };
export function caseParams() {
  return en.works.projects.map(({ id }) => ({ slug: id }));
}

export function languages(path: string) {
  const english = SITE_URL + (path || '/');
  return { en: english, ru: SITE_URL + '/ru' + path, 'x-default': english };
}

function meta(locale: Locale, path: string, title: string, description: string, image = '/works/cosmos/cover.webp'): Metadata {
  const urls = languages(path);
  const fullTitle = path ? title + ' — ' + SITE_NAME : title;
  return {
    title, description,
    alternates: { canonical: urls[locale], languages: urls },
    openGraph: {
      type: path.startsWith('/works/') ? 'article' : 'website',
      title: fullTitle, description, siteName: SITE_NAME, url: urls[locale],
      locale: locale === 'ru' ? 'ru_RU' : 'en_US',
      images: [{ url: image, alt: title }],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [image] },
  };
}

export function pageMeta(locale: Locale, path = '') {
  const russian = locale === 'ru';
  if (path === '/privacy') return meta(locale, path, copy[locale].footer.privacy, russian
    ? 'Как Andrey Epov обрабатывает заявки и использует файлы cookie.'
    : 'How Andrey Epov handles enquiries and uses cookies.');
  return meta(locale, path, russian ? 'Андрей Епов · Независимый CG-художник' : 'Andrey Epov · Independent CG Artist', copy[locale].hero.subtitle, '/artist/social.jpg');
}

export function caseMeta(locale: Locale, slug: string) {
  const project = copy[locale].works.projects.find(p => p.id === slug);
  if (!project) notFound();
  const filters = copy[locale].works.filters;
  const category = filters[project.category as keyof typeof filters];
  return meta(locale, '/works/' + slug, project.title + ' · ' + category, project.description.slice(0, 300), project.cover);
}

export function MarketingHome({ locale }: { locale: Locale }) {
  return <>
    <JsonLd data={[personLd(), professionalServiceLd(), websiteLd(), portfolioLd(copy[locale].works.projects, locale), faqLd(copy[locale].faq.items)]} />
    <HomePage />
  </>;
}

export function CasePage({ locale, slug }: { locale: Locale; slug: string }) {
  const project = copy[locale].works.projects.find(p => p.id === slug);
  if (!project) notFound();
  const prefix = locale === 'ru' ? '/ru' : '';
  return <>
    <JsonLd data={[creativeWorkLd(project, prefix), breadcrumbLd(project, prefix)]} />
    <ProjectDetail slug={slug} />
  </>;
}
