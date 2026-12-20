'use client';

import { useState } from 'react';
import { ArrowUpRight, LayoutGrid, Rows3 } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from '@/i18n/LanguageContext';
import { MasterButton } from './MediaViewer';
import VideoPreview from './VideoPreview';

const selection = [
  { id: 'parfume-simulation', still: '/works/parfume-simulation/04.webp', film: '/works/parfume-simulation/preview-hd.mp4',
    en: 'Glass, silk and soft-body simulations for a perfume study.', ru: 'Стекло, шёлк и симуляция мягких тел в серии о парфюме.' },
  { id: 'cosmos', still: '/works/cosmos/black-hole.webp', film: '/works/cosmos/black-hole.mp4',
    en: 'A moving sky for the LED ceiling of a Moscow pavilion.', ru: 'Космическая панорама на потолке московского павильона.' },
  { id: 'hoodi-cloth', still: '/works/hoodi-cloth/03.webp',
    en: 'From a reference photo to a digital garment, down to the folds.', ru: 'От одной фотографии до цифровой модели с фактурой и складками.' },
  { id: 'thyname-animation', still: '/works/thyname-animation/16.png',
    en: 'A family of seamless transitions for a live stage.', ru: 'Бесшовные переходы между сценами для живого выступления.' },
  { id: 'metallplace', still: '/works/metallplace/still-11.jpg' },
  { id: 'batara-travel', still: '/works/batara-travel/cover.jpg' },
];

export default function ArtistWork() {
  const { locale, prefix, t } = useLanguage();
  const ru = locale === 'ru';
  const [index, setIndex] = useState(false);
  return (
    <section className="ae-work ae-paper ae-wrap" id="works" aria-labelledby="work-title">
      <div className="ae-heading">
        <h2 id="work-title">{ru ? 'Избранные ' : 'Selected '}<em>{ru ? 'работы' : 'work'}</em></h2>
        <div className="ae-views" role="group" aria-label={ru ? 'Вид' : 'Layout'}>
          <button aria-pressed={!index} onClick={() => setIndex(false)}>
            <LayoutGrid size={15} aria-hidden /> {ru ? 'Галерея' : 'Gallery'}
          </button>
          <button aria-pressed={index} onClick={() => setIndex(true)}>
            <Rows3 size={16} aria-hidden /> {ru ? 'Список' : 'Index'}
          </button>
        </div>
      </div>
      <div className="ae-selection" data-index={index}>
        {selection.map(({ id, still, film, en, ru: description }, i) => {
          const project = t.works.projects.find(item => item.id === id);
          if (!project) return null;
          const list = index || i > 3;
          const category = t.works.filters[project.category as keyof typeof t.works.filters];
          return (
            <article key={id} className={list ? 'ae-row' : 'ae-feature'}>
              <Link prefetch={false} href={prefix + '/works/' + id}>
                <span className="ae-index ae-count">0{i+1}</span>
                <div className="ae-image">
                  <Image src={still} alt="" fill sizes={list ? '140px' : '(max-width: 760px) 92vw, 53vw'} />
                  {film && !list && <VideoPreview src={film} />}
                  {!list && <span className="ae-open">{ru ? 'К проекту' : 'View project'} <ArrowUpRight size={17} /></span>}
                </div>
                <div className="ae-caption">
                  <h3>{project.title}</h3>
                  {!list && <p>{ru ? description : en}</p>}
                </div>
                <span className="ae-index ae-meta">{category}</span>
                <span className="ae-index ae-year">{project.year.slice(-4)}</span>
                <ArrowUpRight size={28} strokeWidth={1.4} aria-hidden />
              </Link>
              {!list && i === 0 && <div className="ae-master"><MasterButton compact /></div>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
