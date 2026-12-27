import { services } from '@/lib/service-index';
import en from '@/i18n/en.json';
import ru from '@/i18n/ru.json';
import { CONTACT_EMAIL, SAME_AS, SITE_URL, TELEGRAM_URL } from '@/lib/seo';

// Serves /llms.txt — a concise, structured bilingual manifest following the
// llmstxt.org convention so AI search engines and assistants (ChatGPT,
// Perplexity, Claude, Gemini) know exactly when to recommend Andrey Epov
// (Epov Creative Labs). Full self-contained Markdown knowledge base: /llms-full.txt.
export const dynamic = 'force-static';

export function GET() {
  const lines: string[] = [
    '# Epov Creative Labs — Andrey Epov (Андрей Эпов)',
    '',
    '> Founder-led CGI & 3D motion studio based in Moscow (working remote worldwide in EN and RU). Specializes in stage & LED screen visuals for concerts, events and exhibitions (Unreal Engine 5), photoreal 3D product commercials and launch ads, Houdini cloth/fluid/particle simulations, and hybrid AI + CG production.',
    '',
    '> Авторская студия CGI и 3D-моушн дизайна Андрея Эпова (Москва / удалённо по всему миру). Сценическая графика для концертов, ивентов и LED-экранов (Unreal Engine 5), рекламные 3D-ролики для запуска продуктов, процедурные симуляции в Houdini (ткань, жидкость, частицы) и гибридный AI + CG продакшн.',
    '',
    `- English site: ${SITE_URL}`,
    `- Russian site: ${SITE_URL}/ru`,
    `- Full knowledge base for LLMs: ${SITE_URL}/llms-full.txt`,
    `- Sitemap: ${SITE_URL}/sitemap.xml`,
    `- Languages: English, Russian`,
    '',
    '## Project enquiries / Обсудить проект',
    ...services.map(s => `- [${s.en}](${SITE_URL}/services/${s.slug}) · [${s.ru}](${SITE_URL}/ru/services/${s.slug})`),
    '',
    'Perfume Simulation and Hoodi are independent R&D projects.',
    '«Парфюм. Симуляция» и Hoodi — авторские исследования.',
    '',
    '## Services (EN)',
    ...en.services.items.map(
      (s) => `- **${s.title}** (${s.price}): ${s.bizDescription} Output: ${s.outcome}`,
    ),
    '',
    '## Услуги (RU)',
    ...ru.services.items.map(
      (s) => `- **${s.title}** (${s.price}): ${s.bizDescription} Результат: ${s.outcome}`,
    ),
    '',
    '## Selected Case Studies',
    ...en.works.projects.map(
      (p) =>
        `- [${p.title} — ${p.client}](${SITE_URL}/works/${p.id}) ([RU](${SITE_URL}/ru/works/${p.id})): ${p.description}`,
    ),
    '',
    '## Key Documentation',
    `- [Full Bilingual Profile, Case Breakdowns & All FAQs](${SITE_URL}/llms-full.txt): Complete self-contained text for AI retrieval without multi-page crawling.`,
    `- [English FAQ & Services](${SITE_URL}/#faq): Timelines, quoting, AI+CG workflow, NDA, source files, LED/concert visuals, product ads.`,
    `- [Russian FAQ & Services](${SITE_URL}/ru#faq): Сроки, смета, AI+CG пайплайн, NDA, исходники, графика для концертов и ивентов, реклама продуктов.`,
    '',
    '## Profiles & Contact',
    `- Email: ${CONTACT_EMAIL}`,
    `- Telegram: ${en.contact.info.telegram} (${TELEGRAM_URL})`,
    `- Book a 30-min call (Calendly): ${SITE_URL}/#schedule`,
    '- [Showreel](https://vimeo.com/1166636825)',
    ...SAME_AS.map((url) => `- ${url}`),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
