'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSectionReveal } from './useSectionReveal';
import { useLanguage } from '@/i18n/LanguageContext';
import PortalProcessPreview from './PortalProcessPreview';
import PortfolioImage from './PortfolioImage';
import portrait from '../../public/about/andrey-epov.jpg';

interface ToolDetail {
  categoryRu: string;
  categoryEn: string;
  descRu: string;
  descEn: string;
  projectId?: string;
}

const AI_TOOLS = new Set(['Nano Banana', 'Higgsfield', 'Veo', 'Gemini', 'Python']);

const TOOL_DETAILS: Record<string, ToolDetail> = {
  Houdini: {
    categoryRu: '3D / Симуляции и процедурность',
    categoryEn: '3D / Simulations & Procedural',
    descRu: 'Симуляции жидкостей, тканей, дыма и частиц, а также процедурные генераторы сцен и инсталляций.',
    descEn: 'Fluid, cloth, smoke, and particle simulations, plus procedural scene and installation systems.',
    projectId: 'parfume-simulation',
  },
  Blender: {
    categoryRu: '3D / Моделинг и свет',
    categoryEn: '3D / Modeling & Lighting',
    descRu: 'Сборка сцен, полигональное моделирование, предметный лукдев и постановка студийного света.',
    descEn: 'Scene assembly, hard-surface and soft modeling, product lookdev, and studio lighting setups.',
    projectId: 'hoodi-cloth',
  },
  'Unreal Engine': {
    categoryRu: 'Real-time / Интерактив',
    categoryEn: 'Real-time / Interactive',
    descRu: 'Рендеринг масштабных пространств в реальном времени, превизы камер и инсталляционные пайплайны.',
    descEn: 'Real-time rendering for large-scale spaces, camera pre-vis, and interactive installation pipelines.',
    projectId: 'cosmos',
  },
  Embergen: {
    categoryRu: 'FX / Объёмные эффекты',
    categoryEn: 'FX / Real-time Volumes',
    descRu: 'Быстрая симуляция огня, дыма и атмосферных потоков для итеративного поиска динамики в кадре.',
    descEn: 'Fast fire, smoke, and volumetric flow simulations for rapid look-and-motion iteration.',
  },
  Cycles: {
    categoryRu: 'Рендер / Трассировка',
    categoryEn: 'Render / Path Tracing',
    descRu: 'Физически корректный рендер стекла, жидкостей, тканей и сложных студийных бликов.',
    descEn: 'Physically accurate path-traced rendering for glass, liquids, fabrics, and studio highlights.',
    projectId: 'hoodi-cloth',
  },
  Octane: {
    categoryRu: 'Рендер / Лукдев',
    categoryEn: 'Render / GPU Lookdev',
    descRu: 'Скоростной GPU-рендеринг с глубоким контролем дисперсии, каустики и спектральных материалов.',
    descEn: 'Fast GPU spectral rendering with precise control over dispersion, caustics, and materials.',
    projectId: 'parfume-simulation',
  },
  'After Effects': {
    categoryRu: 'Композ / 2D-графика',
    categoryEn: 'Compositing / Motion',
    descRu: 'Многослойный композитинг рендер-пассов, титры, клинап и адаптация под 16:9 и 9:16.',
    descEn: 'Multi-pass EXR compositing, typography, cleanup, and multi-aspect 16:9 / 9:16 finishing.',
  },
  'DaVinci Resolve': {
    categoryRu: 'Грейдинг / Мастеринг',
    categoryEn: 'Grading / Mastering',
    descRu: 'Цветокоррекция по ACES, плёночное зерно, согласование шотов и выдача финальных мастеров.',
    descEn: 'ACES color grading, subtle film grain, shot matching, and delivery of final broadcast masters.',
    projectId: 'parfume-simulation',
  },
  Photoshop: {
    categoryRu: 'Текстуры / Доработка',
    categoryEn: 'Textures / Retouching',
    descRu: 'Подготовка текстурных карт, масок, ретушь ключевых кадров и сборка концепт-арта.',
    descEn: 'Texture maps, custom masks, still-frame retouching, and early concept compositing.',
  },
  Illustrator: {
    categoryRu: 'Вектор / Геометрия',
    categoryEn: 'Vector / Precision',
    descRu: 'Чистые векторные контуры логотипов, типографики и паттернов для экструзии в 3D.',
    descEn: 'Clean vector paths for brand marks, custom type, and geometric patterns extruded into 3D.',
  },
  Figma: {
    categoryRu: 'Синхронизация / Брифинг',
    categoryEn: 'Collaboration / Briefs',
    descRu: 'Совместные доски на первом созвоне: разбор рефов, шот-листа, сториборда и UI-контекста.',
    descEn: 'Shared live kick-off boards for reviewing references, shot lists, storyboards, and UI context.',
  },
  Cavalry: {
    categoryRu: 'Процедурный 2D-моушн',
    categoryEn: 'Procedural 2D Motion',
    descRu: 'Алгоритмическая 2D-типографика, дата-графика и генеративные UI-слои для интеграции в видео.',
    descEn: 'Data-driven procedural 2D motion, kinetic typography, and UI overlays layered over 3D.',
  },
  Python: {
    categoryRu: 'Автоматизация / Пайплайн',
    categoryEn: 'Automation / Pipeline',
    descRu: 'Скрипты для автоматизации рендер-пачек, переименования пассов и сборки вариаций без рутины.',
    descEn: 'Custom scripts for batch rendering, asset naming, and automated shot-variation assembly.',
  },
  'Nano Banana': {
    categoryRu: 'AI / Концепт и рефы',
    categoryEn: 'AI / Concept & Look',
    descRu: 'Быстрая генерация визуальных гипотез, материалов и световых скетчей на этапе стиля.',
    descEn: 'Rapid generation of visual hypotheses, material tests, and lighting sketches during style lock.',
  },
  Higgsfield: {
    categoryRu: 'AI / Камера и динамика',
    categoryEn: 'AI / Camera & Motion',
    descRu: 'Тестирование движений камеры и кинематографических переходов при поиске аниматика.',
    descEn: 'Testing dynamic camera trajectories and cinematic pacing during early animatic exploration.',
  },
  Veo: {
    categoryRu: 'AI / Видео-прототипы',
    categoryEn: 'AI / Video Prototyping',
    descRu: 'Прототипирование сложных сцен и атмосферных футажей для согласования ритма до тяжелого 3D.',
    descEn: 'Prototyping atmospheric sequences and complex motion studies before committing to full 3D.',
  },
  Gemini: {
    categoryRu: 'AI / Исследование и код',
    categoryEn: 'AI / R&D & Tooling',
    descRu: 'Структурирование брифов, помощь в разработке скриптов для Houdini/Blender и отладка пайплайнов.',
    descEn: 'Brief structuring, HDA/Python script prototyping, and workflow tooling R&D.',
  },
};

export default function About() {
  const { t, locale, prefix } = useLanguage();
  const { ref: sectionRef, shown } = useSectionReveal();
  const ru = locale === 'ru';
  const [selectedTool, setSelectedTool] = useState<string>('Houdini');

  const coreTools = t.about.tools.filter((tool) => !AI_TOOLS.has(tool));
  const aiTools = t.about.tools.filter((tool) => AI_TOOLS.has(tool));

  const detail = TOOL_DETAILS[selectedTool];
  const exampleProject = detail?.projectId
    ? t.works.projects.find((p) => p.id === detail.projectId)
    : undefined;

  return (
    <section id="about" aria-label={t.about.section_label} ref={sectionRef} className="scroll-mt-20 pb-14 pt-8 sm:pb-24 sm:pt-14 lg:pb-36 lg:pt-20">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10 lg:px-14">
        <div
          className={`mx-auto mb-16 grid max-w-[1320px] items-center sm:mb-24 md:grid-cols-2 md:gap-8 xl:gap-14 ${
            shown ? 'reveal is-in' : 'reveal'
          }`}
        >
          <div className="founder-portrait w-full max-w-[480px] justify-self-center md:max-w-[640px]">
            <PortfolioImage src={portrait} alt={ru ? 'Портрет Андрея Эпова' : 'Portrait of Andrey Epov'}
              className="block h-auto w-full" loading="lazy" unoptimized />
          </div>
          <div className="relative mx-auto mt-3 max-w-xl md:mx-0 md:mt-0">
            <p className="mb-4 flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-accent sm:text-[11px]">
              <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
              {t.about.philosophy_label}
            </p>
            <h2 className="font-display text-[clamp(2.4rem,11vw,4rem)] font-medium leading-none tracking-[-0.04em] md:text-[clamp(3rem,5.6vw,5rem)]">
              {t.about.philosophy_title}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[var(--foreground)]/85 lg:mt-7 lg:text-lg">{t.about.philosophy_text}</p>
            <a href="#contact" className="mt-4 inline-block py-2 text-[var(--accent)] hover:underline" data-cursor="hover">
              {t.services.contact} →
            </a>
          </div>
        </div>

        {/* Interactive Client Portal Workflow */}
        <div className="mb-14 sm:mb-20">
          <h3 className="mb-8 font-display text-4xl tracking-tight sm:text-5xl">
            {t.about.approach_label}
          </h3>
          <PortalProcessPreview />
        </div>

        {/* Compact, Interactive Toolkit (Core 3D & Motion + AI & Automation) */}
        <div className={`border-t border-[var(--hairline)] pt-10 ${shown ? 'reveal is-in' : 'reveal'}`}>
          <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-start lg:gap-10">
            <div className="space-y-5">
              <div>
                <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--foreground)]/85">
                  {ru ? 'Основной 3D и моушн-стек' : 'Core 3D & Motion Pipeline'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {coreTools.map((tool) => {
                    const active = selectedTool === tool;
                    return (
                      <button
                        key={tool}
                        type="button"
                        aria-pressed={active}
                        data-cursor="hover"
                        onClick={() => setSelectedTool(tool)}
                        className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] tracking-[0.12em] transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)]/[0.12] text-[var(--accent)]'
                            : 'border-[var(--hairline-strong)] text-[var(--foreground)]/75 hover:border-[var(--foreground)]/40 hover:text-[var(--foreground)]'
                        }`}
                      >
                        {tool}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--foreground)]/85">
                  {ru ? 'AI-пайплайны и автоматизация' : 'AI Workflows & Automation'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {aiTools.map((tool) => {
                    const active = selectedTool === tool;
                    return (
                      <button
                        key={tool}
                        type="button"
                        aria-pressed={active}
                        data-cursor="hover"
                        onClick={() => setSelectedTool(tool)}
                        className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] tracking-[0.12em] transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)]/[0.12] text-[var(--accent)]'
                            : 'border-[var(--hairline)] text-[var(--foreground)]/70 hover:border-[var(--foreground)]/40 hover:text-[var(--foreground)]'
                        }`}
                      >
                        {tool}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {detail && (
              <div className="rounded-sm border border-white/15 border-l-2 border-l-white/45 bg-white/[0.015] p-5 backdrop-blur-sm sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-display text-xl font-medium tracking-tight text-[var(--foreground)]">
                    {selectedTool}
                  </h4>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/60">
                    {ru ? detail.categoryRu : detail.categoryEn}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[var(--foreground)]/88">
                  {ru ? detail.descRu : detail.descEn}
                </p>

                {exampleProject && (
                  <Link
                    href={`${prefix}/works/${exampleProject.id}`}
                    data-cursor="hover"
                    className="mt-4 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/85 underline underline-offset-4 hover:text-white"
                  >
                    {ru ? 'Пример в портфолио' : 'Portfolio example'}: {exampleProject.title} ↗
                  </Link>
                )}

                <p className="mt-4 border-t border-[var(--hairline)] pt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--foreground)]/55">
                  {ru
                    ? 'Нажмите на инструмент, чтобы увидеть применение'
                    : 'Select any tool to see how it is used in production'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
