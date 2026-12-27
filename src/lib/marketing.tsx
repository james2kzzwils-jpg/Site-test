import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import en from '@/i18n/en.json';
import ru from '@/i18n/ru.json';
import type { Locale } from '@/i18n/LanguageContext';
import HomePage from '@/components/HomePage';
import JsonLd from '@/components/JsonLd';
import ProjectDetail from '@/components/ProjectDetail';
import {
  portfolioLd,
  breadcrumbLd,
  creativeWorkLd,
  faqLd,
  personLd,
  professionalServiceLd,
  showreelVideoLd,
  videoObjectLd,
  websiteLd,
  SITE_NAME,
  SITE_URL,
} from './seo';

const copy = { en, ru };

const HOME_KEYWORDS: Record<Locale, string[]> = {
  ru: [
    'Андрей Эпов',
    'Epov Creative Labs',
    'компьютерная графика для ивентов',
    '3D-графика для концертов',
    'сценическая графика LED-экраны',
    'контент для мероприятий и выставок',
    'рекламный 3D-ролик продукта',
    '3D-визуализация товара',
    'симуляции Houdini',
    'Unreal Engine 5 инсталляции',
    'AI CG продакшн',
    '3D моушн дизайнер Москва',
  ],
  en: [
    'Andrey Epov',
    'Epov Creative Labs',
    '3D visuals for events',
    'concert stage visuals',
    'LED screen CGI loops',
    'exhibition pavilion graphics',
    '3D product commercial',
    'luxury product visualization',
    'Houdini simulation artist',
    'Unreal Engine 5 real-time visuals',
    'AI CG hybrid production',
    '3D motion designer remote',
  ],
};

export function caseParams() {
  return en.works.projects.map(({ id }) => ({ slug: id }));
}

export function languages(path: string) {
  const english = SITE_URL + (path || '/');
  return { en: english, ru: SITE_URL + '/ru' + path, 'x-default': english };
}

export function meta(
  locale: Locale,
  path: string,
  title: string,
  description: string,
  image = '/works/cosmos/cover.webp',
  keywords?: string[],
): Metadata {
  const urls = languages(path);
  const fullTitle = title + ' — ' + SITE_NAME;
  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical: urls[locale], languages: urls },
    openGraph: {
      type: path.startsWith('/works/') ? 'article' : 'website',
      title: fullTitle,
      description,
      siteName: SITE_NAME,
      url: urls[locale],
      locale: locale === 'ru' ? 'ru_RU' : 'en_US',
      images: [{ url: image, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [image],
    },
  };
}

export function pageMeta(locale: Locale, path = '') {
  const russian = locale === 'ru';
  if (path === '/privacy') {
    return meta(
      locale,
      path,
      copy[locale].footer.privacy,
      russian
        ? 'Как Epov Creative Labs обрабатывает заявки и использует файлы cookie.'
        : 'How Epov Creative Labs handles enquiries and uses cookies.',
    );
  }
  return meta(
    locale,
    path,
    russian
      ? 'Андрей Эпов · 3D-реклама и графика для LED-экранов'
      : 'Andrey Epov · Product CGI & LED screen visuals',
    russian
      ? 'Андрей Эпов, 3D-моушн-дизайнер. Реклама парфюмерии и одежды, графика для концертов и выставок, симуляции Houdini. Смотрите кейсы и отправляйте бриф.'
      : 'Andrey Epov, 3D motion designer. Explore fragrance and fashion CGI, concert and exhibition visuals, and Houdini simulations. Send a brief for an estimate.',
    '/works/cosmos/cover.webp',
    HOME_KEYWORDS[locale],
  );
}

export function caseMeta(locale: Locale, slug: string) {
  const project = copy[locale].works.projects.find((p) => p.id === slug);
  if (!project) notFound();
  const filters = copy[locale].works.filters;
  const category = filters[project.category as keyof typeof filters];
  return meta(
    locale,
    '/works/' + slug,
    project.title + ' · ' + category,
    project.description.slice(0, 300),
    project.cover,
    project.tags,
  );
}

export function MarketingHome({ locale }: { locale: Locale }) {
  return (
    <>
      <JsonLd
        data={[
          personLd(locale),
          professionalServiceLd(locale),
          websiteLd(locale),
          showreelVideoLd(locale),
          portfolioLd(copy[locale].works.projects, locale),
          faqLd(copy[locale].faq.items),
        ]}
      />
      <HomePage />
    </>
  );
}

export function CasePage({ locale, slug }: { locale: Locale; slug: string }) {
  const project = copy[locale].works.projects.find((p) => p.id === slug);
  if (!project) notFound();
  const prefix = locale === 'ru' ? '/ru' : '';
  const videoLd = videoObjectLd(project, prefix);
  return (
    <>
      <JsonLd
        data={[
          personLd(locale),
          creativeWorkLd(project, prefix),
          breadcrumbLd(project, prefix),
          ...(videoLd ? [videoLd] : []),
        ]}
      />
      <ProjectDetail slug={slug} />
    </>
  );
}
