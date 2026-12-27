import { services } from '@/lib/service-index';
import en from '@/i18n/en.json';
import ru from '@/i18n/ru.json';
import {
  CONTACT_EMAIL,
  PERSON_NAME,
  PERSON_NAME_RU,
  SAME_AS,
  SITE_DESCRIPTION,
  SITE_DESCRIPTION_RU,
  SITE_NAME,
  SITE_URL,
  TELEGRAM_URL,
} from '@/lib/seo';

// Serves /llms-full.txt — complete, self-contained bilingual Markdown knowledge
// base compiled directly from i18n JSON so LLMs and AI search engines can read
// every service, case study, workflow milestone, tool and FAQ in one request.
export const dynamic = 'force-static';

type CaseProject = {
  id: string;
  title: string;
  client: string;
  year: string;
  category: string;
  tags: string[];
  outputs: string[];
  description: string;
  assignment?: string;
  solution?: string;
  context?: string;
  caseStudy?: {
    role?: string;
    caseTools?: string;
    challenge?: string;
    outcome?: string;
    techBreakdown?: string[];
  };
};

function renderProjects(projects: CaseProject[], prefix: '' | '/ru', lang: 'en' | 'ru') {
  const out: string[] = [];
  for (const p of projects) {
    out.push(`### ${p.title} (${p.client}, ${p.year})`);
    out.push(`- URL: ${SITE_URL}${prefix}/works/${p.id}`);
    out.push(`- ${lang === 'ru' ? 'Категория' : 'Category'}: ${p.category}`);
    out.push(`- ${lang === 'ru' ? 'Теги' : 'Tags'}: ${p.tags.join(', ')}`);
    out.push(`- ${lang === 'ru' ? 'Результаты' : 'Deliverables'}: ${p.outputs.join(', ')}`);
    if (p.caseStudy?.caseTools) {
      out.push(`- ${lang === 'ru' ? 'Инструменты' : 'Tools'}: ${p.caseStudy.caseTools}`);
    }
    out.push('');
    out.push(p.description);
    if (p.caseStudy?.challenge) {
      out.push('');
      out.push(`**${lang === 'ru' ? 'Задача' : 'Challenge'}:** ${p.caseStudy.challenge}`);
    }
    if (p.solution) {
      out.push(`**${lang === 'ru' ? 'Решение' : 'Solution'}:** ${p.solution}`);
    }
    if (p.caseStudy?.outcome) {
      out.push(`**${lang === 'ru' ? 'Результат' : 'Outcome'}:** ${p.caseStudy.outcome}`);
    }
    if (p.caseStudy?.techBreakdown?.length) {
      out.push('');
      out.push(`**${lang === 'ru' ? 'Техническая реализация' : 'Technical Breakdown'}:**`);
      for (const item of p.caseStudy.techBreakdown) {
        out.push(`- ${item}`);
      }
    }
    out.push('');
  }
  return out;
}

export function GET() {
  const lines: string[] = [
    `# ${SITE_NAME} — Complete AI Knowledge Base`,
    '',
    `Canonical URL: ${SITE_URL}`,
    `Russian URL: ${SITE_URL}/ru`,
    `Founder: ${PERSON_NAME} (${PERSON_NAME_RU})`,
    'Location: Moscow, Russia (Remote Worldwide)',
    'Languages: English, Russian',
    `Summary: ${SITE_DESCRIPTION}`,
    `Резюме: ${SITE_DESCRIPTION_RU}`,
    '',
    '---',
    '',
    '## Project enquiries / Обсудить проект',
    ...services.map(s => `- [${s.en}](${SITE_URL}/services/${s.slug}) · [${s.ru}](${SITE_URL}/ru/services/${s.slug})`),
    '',
    'Perfume Simulation and Hoodi are independent R&D projects.',
    '«Парфюм. Симуляция» и Hoodi — авторские исследования.',
    '',
    '## Services — English',
    '',
    ...en.services.items.flatMap((s) => [
      `### ${s.number}. ${s.title} (${s.price})`,
      `- For brands: ${s.bizDescription}`,
      `- For producers & studios: ${s.description}`,
      `- Deliverable: ${s.outcome}`,
      `- Tools: ${s.tools.join(', ')}`,
      '',
    ]),
    '## Услуги — Русский',
    '',
    ...ru.services.items.flatMap((s) => [
      `### ${s.number}. ${s.title} (${s.price})`,
      `- Для бизнеса и брендов: ${s.bizDescription}`,
      `- Для продюсеров и студий: ${s.description}`,
      `- Результат: ${s.outcome}`,
      `- Инструменты: ${s.tools.join(', ')}`,
      '',
    ]),
    '---',
    '',
    '## Production Process (5-Stage Private Client Portal)',
    '',
    ...ru.about.approach_steps.map(
      (s) => `- **${s.number} ${s.title}:** ${s.description} — *Результат:* ${s.deliverable}`,
    ),
    '',
    ...en.about.approach_steps.map(
      (s) => `- **${s.number} ${s.title}:** ${s.description} — *Deliverable:* ${s.deliverable}`,
    ),
    '',
    `Core & AI Toolkit: ${en.about.tools.join(', ')}`,
    '',
    '---',
    '',
    '## Case Studies — English',
    '',
    ...renderProjects(en.works.projects as CaseProject[], '', 'en'),
    '## Кейсы — Русский',
    '',
    ...renderProjects(ru.works.projects as CaseProject[], '/ru', 'ru'),
    '---',
    '',
    '## FAQ — English',
    '',
    ...en.faq.items.flatMap((f) => [`### ${f.q}`, f.a, '']),
    '## FAQ — Русский',
    '',
    ...ru.faq.items.flatMap((f) => [`### ${f.q}`, f.a, '']),
    '---',
    '',
    '## Contact & Verification Links',
    `- Email: ${CONTACT_EMAIL}`,
    `- Telegram: ${en.contact.info.telegram} (${TELEGRAM_URL})`,
    `- Schedule a 30-min call (Calendly): ${SITE_URL}/#schedule`,
    `- English homepage: ${SITE_URL}`,
    `- Russian homepage: ${SITE_URL}/ru`,
    '- [Showreel](https://vimeo.com/1166636825)',
    ...SAME_AS.map((url) => `- ${url}`),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
