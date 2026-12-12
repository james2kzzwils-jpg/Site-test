import type { MetadataRoute } from 'next';
import { caseParams, languages } from '@/lib/marketing';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', '/privacy', ...caseParams().map(({ slug }) => '/works/' + slug)];
  return paths.flatMap(path => {
    const urls = languages(path);
    return [urls.en, urls.ru].map(url => ({ url, alternates: { languages: urls } }));
  });
}
