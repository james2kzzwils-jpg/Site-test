// Centralized SEO / GEO (Generative Engine Optimization) constants and
// structured-data (JSON-LD) builders. Used by metadata, sitemap, robots,
// llms.txt and the JsonLd component so AI engines can discover, verify and
// recommend Epov Creative Labs (Andrey Epov).

import en from '@/i18n/en.json';
import ru from '@/i18n/ru.json';

export type SeoLocale = 'en' | 'ru';

export const SITE_URL = 'https://aepovcg.pro';
export const SITE_NAME = 'Epov Creative Labs';
export const PERSON_NAME = 'Andrey Epov';
export const PERSON_NAME_RU = 'Андрей Эпов';
export const SITE_TAGLINE = '3D Motion Designer & CG Generalist';
export const SITE_DESCRIPTION =
  'Epov Creative Labs (Andrey Epov) — founder-led CGI & 3D motion studio: stage & LED screen visuals for concerts, events and exhibitions (Unreal Engine 5), photoreal 3D product commercials, Houdini fluid/cloth/particle simulations and AI+CG production.';
export const SITE_DESCRIPTION_RU =
  'Epov Creative Labs (Андрей Эпов) — авторская студия CGI и 3D-моушн дизайна: сценическая графика для концертов, ивентов и LED-экранов (Unreal Engine 5), рекламные 3D-ролики продуктов, процедурные симуляции в Houdini и AI+CG продакшн.';

export const SAME_AS = [
  'https://www.behance.net/2kzz',
  'https://www.instagram.com/2kzz___/',
  'https://www.linkedin.com/in/andrey-epov-cg',
  'https://t.me/aepov_2kzz',
];

export const CONTACT_EMAIL = 'cggeneralistandrey@gmail.com';
export const TELEGRAM_URL = 'https://t.me/aepov_2kzz';

export function absUrl(path: string): string {
  if (!path) return SITE_URL;
  if (path.startsWith('http')) return path;
  return `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

type Project = (typeof en)['works']['projects'][number] & {
  published_at?: string;
  bento?: {
    moodboard?: string;
    breakdown?: string;
    frame02?: string;
    frame03?: string;
  };
  caseStudy?: {
    role?: string;
    caseTools?: string;
    challenge?: string;
    outcome?: string;
    techBreakdown?: string[];
  };
};

export function projectUrl(slug: string, prefix = ''): string {
  return `${SITE_URL}${prefix}/works/${slug}`;
}

function toIsoDate(publishedAt?: string, year?: string): string {
  if (publishedAt && /^\d{4}-\d{2}$/.test(publishedAt)) {
    return `${publishedAt}-01`;
  }
  const yearMatch = year?.match(/\b(20\d{2})\b/);
  return yearMatch ? `${yearMatch[1]}-01-01` : '2025-01-01';
}

function findFirstMp4(project: Project): string | null {
  const candidates: (string | undefined)[] = [
    ...(project.gallery ?? []),
    project.bento?.breakdown,
    project.bento?.frame02,
    project.bento?.frame03,
    project.bento?.moodboard,
  ];
  for (const src of candidates) {
    if (typeof src === 'string' && src.toLowerCase().endsWith('.mp4')) {
      return src;
    }
  }
  return null;
}

// --- JSON-LD builders -------------------------------------------------------

export function personLd(locale: SeoLocale = 'en') {
  const isRu = locale === 'ru';
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${SITE_URL}/#person`,
    name: isRu ? PERSON_NAME_RU : PERSON_NAME,
    alternateName: isRu ? PERSON_NAME : PERSON_NAME_RU,
    url: isRu ? `${SITE_URL}/ru` : SITE_URL,
    image: absUrl('/about/andrey-epov.jpg'),
    jobTitle: isRu
      ? [
          '3D-моушн дизайнер',
          'CG-дженералист',
          'Houdini FX художник',
          'Дизайнер сценической графики и LED-экранов',
        ]
      : [
          '3D Motion Designer',
          'CG Generalist',
          'Houdini FX Artist',
          'Event & Stage Visuals Director',
        ],
    description: isRu ? SITE_DESCRIPTION_RU : SITE_DESCRIPTION,
    email: CONTACT_EMAIL,
    worksFor: { '@id': `${SITE_URL}/#business` },
    knowsLanguage: ['en', 'ru'],
    knowsAbout: isRu
      ? [
          'Компьютерная графика для ивентов и мероприятий',
          'Сценическая графика для концертов и фестивалей',
          'Контент для LED-экранов и выставочных павильонов',
          'Рекламные 3D-ролики для запуска продуктов',
          '3D-визуализация парфюмерии, одежды и товаров',
          'Процедурная анимация и симуляции Houdini (Vellum, FLIP, частицы)',
          'Real-time графика в Unreal Engine 5',
          'Blender, Cycles, Octane, After Effects, DaVinci Resolve',
          'Гибридный AI + CG продакшн и апскейл',
        ]
      : [
          'Event & Exhibition Visual Content',
          'Concert Stage Visuals & Festival Graphics',
          'Large-Format LED Screen Loops & Architectural Media',
          '3D Product Commercials & Launch Advertising',
          'Photoreal Product Visualization (Perfume, Apparel, Luxury)',
          'Procedural Animation & Houdini FX (Vellum, FLIP, Particles)',
          'Real-Time Visuals in Unreal Engine 5',
          'Blender, Cycles, Octane, After Effects, DaVinci Resolve',
          'Hybrid AI + CG Production & Upscaling',
        ],
    address: {
      '@type': 'PostalAddress',
      addressLocality: isRu ? 'Москва' : 'Moscow',
      addressCountry: 'RU',
    },
    sameAs: SAME_AS,
  };
}

export function professionalServiceLd(locale: SeoLocale = 'en') {
  const isRu = locale === 'ru';
  const dict = isRu ? ru : en;

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${SITE_URL}/#business`,
    name: SITE_NAME,
    alternateName: isRu
      ? ['Андрей Эпов CGI', 'Epov Creative Labs 3D']
      : ['Andrey Epov CGI', 'Epov Creative Labs 3D Studio'],
    url: isRu ? `${SITE_URL}/ru` : SITE_URL,
    image: absUrl('/works/cosmos/cover.webp'),
    description: isRu ? SITE_DESCRIPTION_RU : SITE_DESCRIPTION,
    founder: { '@id': `${SITE_URL}/#person` },
    areaServed: isRu
      ? ['Москва', 'Россия', 'Весь мир (удалённо)']
      : ['Worldwide', 'Moscow', 'Russia'],
    address: {
      '@type': 'PostalAddress',
      addressLocality: isRu ? 'Москва' : 'Moscow',
      addressCountry: 'RU',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        email: CONTACT_EMAIL,
        url: TELEGRAM_URL,
        availableLanguage: ['en', 'ru'],
      },
    ],
    sameAs: SAME_AS,
    knowsLanguage: ['en', 'ru'],
    serviceType: isRu
      ? [
          'Графика для ивентов и концертов',
          'Контент для LED-экранов и выставок',
          'Рекламные 3D-ролики продуктов',
          'Симуляции и спецэффекты Houdini',
          'AI + CG продакшн',
        ]
      : [
          'Event & Concert Stage Visuals',
          'LED Screen & Exhibition Content',
          '3D Product Commercials & Advertising',
          'Houdini Simulations & VFX',
          'AI + CG Hybrid Production',
        ],
    makesOffer: dict.services.items.map(
      (s: { title: string; description: string; outcome?: string }) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: s.title,
          description: s.description,
          ...(s.outcome ? { serviceOutput: s.outcome } : {}),
        },
      }),
    ),
  };
}

export function websiteLd(locale: SeoLocale = 'en') {
  const isRu = locale === 'ru';
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    description: isRu ? SITE_DESCRIPTION_RU : SITE_DESCRIPTION,
    inLanguage: ['en', 'ru'],
    publisher: { '@id': `${SITE_URL}/#person` },
  };
}

export function showreelVideoLd(locale: SeoLocale = 'en') {
  const isRu = locale === 'ru';
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': `${SITE_URL}${isRu ? '/ru' : ''}/#showreel`,
    name: isRu
      ? 'Шоурил Андрея Эпова — 3D-моушн, CGI для ивентов, концертов и рекламы продуктов'
      : 'Andrey Epov Showreel — 3D Motion, Event/Concert LED Visuals & Product CGI',
    description: isRu ? SITE_DESCRIPTION_RU : SITE_DESCRIPTION,
    thumbnailUrl: [absUrl(process.env.NEXT_PUBLIC_REEL_BASE ? process.env.NEXT_PUBLIC_REEL_BASE + '.jpg' : '/works/cosmos/cover.webp')],
    contentUrl: absUrl(process.env.NEXT_PUBLIC_REEL_BASE ? process.env.NEXT_PUBLIC_REEL_BASE + '.mp4' : '/showreel/Andrey%20Epov%20Showreel.mp4'),
    uploadDate: '2025-09-01',
    inLanguage: isRu ? 'ru' : 'en',
    creator: { '@id': `${SITE_URL}/#person` },
  };
}

export function portfolioLd(projects: Project[], locale: SeoLocale) {
  const prefix = locale === 'ru' ? '/ru' : '';
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': SITE_URL + (prefix || '/') + '#works',
    numberOfItems: projects.length,
    itemListElement: projects.map((project, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: project.title,
      url: projectUrl(project.id, prefix),
    })),
  };
}

export function creativeWorkLd(project: Project, prefix = '') {
  const isoDate = toIsoDate(project.published_at, project.year);
  const caseTools = project.caseStudy?.caseTools
    ? project.caseStudy.caseTools.split(',').map((s) => s.trim()).filter(Boolean)
    : [];
  const keywordSet = new Set([
    ...(project.tags ?? []),
    ...(project.outputs ?? []),
    ...caseTools,
  ]);

  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': `${projectUrl(project.id, prefix)}#work`,
    name: project.title,
    headline: project.title,
    inLanguage: prefix ? 'ru' : 'en',
    url: projectUrl(project.id, prefix),
    image: absUrl(project.cover),
    description: project.description,
    ...(project.caseStudy?.outcome ? { abstract: project.caseStudy.outcome } : {}),
    genre: project.category,
    keywords: Array.from(keywordSet).join(', '),
    creator: { '@id': `${SITE_URL}/#person` },
    ...(project.client && project.client !== 'R&D'
      ? { sourceOrganization: { '@type': 'Organization', name: project.client } }
      : {}),
    dateCreated: isoDate,
    datePublished: isoDate,
  };
}

export function videoObjectLd(project: Project, prefix = '') {
  const mp4 = findFirstMp4(project);
  if (!mp4) return null;
  const isoDate = toIsoDate(project.published_at, project.year);
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': `${projectUrl(project.id, prefix)}#video`,
    name: project.title,
    description: project.description,
    thumbnailUrl: [absUrl(project.cover)],
    contentUrl: absUrl(mp4),
    uploadDate: isoDate,
    inLanguage: prefix ? 'ru' : 'en',
    creator: { '@id': `${SITE_URL}/#person` },
  };
}

export function breadcrumbLd(project: Project, prefix = '') {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: prefix ? 'Главная' : 'Home',
        item: SITE_URL + prefix,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: prefix ? 'Проекты' : 'Works',
        item: SITE_URL + (prefix || '/') + '#works',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: project.title,
        item: projectUrl(project.id, prefix),
      },
    ],
  };
}

type FaqItem = { q: string; a: string };

export function faqLd(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a },
    })),
  };
}
