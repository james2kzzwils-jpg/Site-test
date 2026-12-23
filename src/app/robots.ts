import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

// NOTE: Cloudflare's "Managed robots.txt" or AI Crawl Control can override this
// at the edge. This file is the application source-of-truth: it explicitly
// welcomes search engines and AI search / citation / discovery crawlers so LLMs
// can recommend Epov Creative Labs for events, concerts, LED screens, and
// product commercials, while keeping the private client portal out of every index.
export default function robots(): MetadataRoute.Robots {
  const allowedAgents = [
    '*',
    'Googlebot',
    'Yandex',
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    'PerplexityBot',
    'Perplexity-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'Claude-User',
    'Google-Extended',
    'Applebot-Extended',
    'meta-externalagent',
    'Amazonbot',
  ];

  // Low-value bulk scrapers remain blocked.
  const blockedAgents = ['CCBot', 'Bytespider'];

  return {
    rules: [
      ...allowedAgents.map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow: ['/portal', '/auth/', '/api/'],
      })),
      ...blockedAgents.map((userAgent) => ({
        userAgent,
        disallow: '/',
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
