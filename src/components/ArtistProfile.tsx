'use client';

import Image from 'next/image';
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { track } from '@/lib/conversions';
import PortalProcessPreview from './PortalProcessPreview';

const clips = ['01-simulations','02-full-cycle','03-product-viz','04-ai-cg'];

export function Expertise() {
  const { t, locale } = useLanguage();
  const ru = locale === 'ru';
  const [active, setActive] = useState(0);
  const [demo, setDemo] = useState(false);
  const clip = clips[active];

  return (
    <section className="ae-expertise ae-wrap" id="services" aria-labelledby="expertise-title">
      <div className="ae-heading">
        <h2 id="expertise-title">{ru ? 'Чем ' : 'My '}<em>{ru ? 'помогу' : 'expertise'}</em></h2>
        <a href="#brief" className="ae-under">{ru ? 'Обсудить проект' : 'Start a project'} <ArrowUpRight size={19} /></a>
      </div>
      <div className="ae-examples">
        <div className="ae-screen">
          <video key={clip} controls playsInline preload="none" onPlay={e => { e.currentTarget.dataset.started = 'true'; }} aria-label={t.services.items[active].title}
            poster={'/posters/services/' + clip + '.webp'}
            src={'/services/' + clip + (active === 3 ? '-web' : '') + '.mp4'} />
        </div>
        <div>
          {t.services.items.map((item, i) => (
            <div key={item.title} className="ae-capability">
              <h3><button type="button" aria-expanded={i === active} aria-controls={'service-' + i}
                aria-disabled={active === i} onClick={() => {
                  if (active !== i) { setActive(i); track('service_open'); }
                }}>
                <span className="ae-index">0{i+1}</span>{item.title}<Plus strokeWidth={1.35} aria-hidden />
              </button></h3>
              <div id={'service-' + i} hidden={active !== i}>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <details id="process" className="ae-demo" onToggle={e => setDemo(e.currentTarget.open)}>
        <summary>
          <span>{ru ? 'От брифа до финального кадра' : 'From brief to final frame'}</span>
          <span className="ae-under">{ru ? 'Демо кабинета' : 'Try the client portal'} <Plus size={20} /></span>
        </summary>
        {demo && <PortalProcessPreview />}
      </details>
    </section>
  );
}

export function ArtistProfile() {
  const { locale } = useLanguage();
  const ru = locale === 'ru';
  const [shot, setShot] = useState(0);
  const photos = [
    { src: 'portrait', alt: ru ? 'Портрет Андрея Епова у озера' : 'Portrait of Andrey Epov by the lake' },
    { src: 'orbit', alt: ru ? 'Андрей и хромированное кольцо над озером' : 'Andrey and a chrome ring above the water' },
  ];
  return (
    <section className="ae-about ae-wrap ae-paper" id="about" aria-labelledby="about-title">
      <div className="ae-photos">
        <div className="ae-album" data-shot={shot}>
          {photos.map(({ src, alt }, i) =>
            <Image key={src} alt={alt} src={'/artist/' + src + '.webp'} width={1080} height={1350}
              unoptimized aria-hidden={shot !== i} className={i === shot ? 'ae-front' : 'ae-back'} />
          )}
        </div>
        <div className="ae-photo-controls">
          <span aria-live="polite" className="ae-index">{ru ? 'Автопортрет' : 'Self-portrait'} 0{shot + 1} / 02</span>
          <button aria-label={ru ? 'Предыдущий портрет' : 'Previous portrait'} onClick={() => setShot(1-shot)}><ArrowLeft size={21} /></button>
          <button aria-label={ru ? 'Следующий портрет' : 'Next portrait'} onClick={() => setShot(1-shot)}><ArrowRight size={21} /></button>
        </div>
      </div>
      <div className="ae-intro">
        <span className="ae-index">{ru ? 'О себе' : 'About the artist'}</span>
        <h2 id="about-title">{ru ? 'Андрей ' : 'Andrey '}<em>{ru ? 'Епов' : 'Epov'}</em></h2>
        <p>{ru ? 'Я создаю продуктовые ролики и симуляции в Houdini для брендов и продакшенов по всему миру.' : 'I make product films and Houdini simulations for brands and production studios worldwide.'}</p>
        <p>{ru ? 'Мне интересно, как движется материал. Как шёлк ложится на стекло, где на ткани появится складка и что зритель заметит в первые секунды.' : 'My work starts with how materials move. How silk settles on glass, where a sleeve creases, what catches your eye in the first second of a shot.'}</p>
        <p>{ru ? 'Могу взять ролик целиком или подключиться к вашей команде на этапе симуляций, разработки стиля или света.' : 'I can take a film from storyboard to delivery, or join your team for simulation, look development or lighting.'}</p>
        <a href="#contact" className="ae-under">{ru ? 'Написать мне' : 'Work with me'} <ArrowUpRight size={19} /></a>
      </div>
    </section>
  );
}

export function ArtistFaq() {
  const { t, locale } = useLanguage();
  return (
    <section className="ae-faq ae-wrap ae-paper" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">{locale === 'ru' ? 'Вопросы' : 'FAQ'}</h2>
      <div>{t.faq.items.map(item => (
        <details key={item.q} name="faq">
          <summary>{item.q}<Plus size={22} strokeWidth={1.3} aria-hidden /></summary>
          <p>{item.a}</p>
        </details>
      ))}</div>
    </section>
  );
}
