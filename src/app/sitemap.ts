import type { MetadataRoute } from 'next';
import { caseParams, languages } from '@/lib/marketing';

const LAST_MODIFIED = new Date('2026-12-24');

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', '/privacy', ...caseParams().map(({ slug }) => '/works/' + slug)];
  return paths.flatMap((path) => {
    const urls = languages(path);
    const changeFrequency =
      path === '' ? 'weekly' : path === '/privacy' ? 'yearly' : 'monthly';
    const priority = path === '' ? 1.0 : path === '/privacy' ? 0.3 : 0.9;
    return [urls.en, urls.ru].map((url) => ({
      url,
      lastModified: LAST_MODIFIED,
      changeFrequency,
      priority,
      alternates: { languages: urls },
    }));
  });
}
