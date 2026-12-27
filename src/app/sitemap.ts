import { services } from '@/lib/service-index';
import type { MetadataRoute } from 'next';
import { caseParams, languages } from '@/lib/marketing';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', '/privacy', ...services.map(s => '/services/' + s.slug), ...caseParams().map(({ slug }) => '/works/' + slug)];
  return paths.flatMap((path) => {
    const urls = languages(path);
    const changeFrequency =
      path === '' ? 'weekly' : path === '/privacy' ? 'yearly' : 'monthly';
    const priority = path === '' ? 1.0 : path === '/privacy' ? 0.3 : 0.9;
    return [urls.en, urls.ru].map((url) => ({
      url,
      changeFrequency,
      priority,
      alternates: { languages: urls },
    }));
  });
}
