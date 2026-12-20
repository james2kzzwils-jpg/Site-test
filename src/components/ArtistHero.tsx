'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Pause, Play } from 'lucide-react';
import Image from 'next/image';
import { useLanguage } from '@/i18n/LanguageContext';
import ShowreelModal from './ShowreelModal';
import ArtistNavigation from './ArtistNavigation';
import type { mountSculpture } from './sculpture';

export default function ArtistHero() {
  const ru = useLanguage().locale === 'ru';
  const [finish, setFinish] = useState(0);
  const [reel, setReel] = useState(false);
  const [paused, setPaused] = useState(false);
  const [staticOnly, setStaticOnly] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mirror = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLElement>(null);
  const scene = useRef<ReturnType<typeof mountSculpture> | null>(null);
  const names = ru ? ['Хром', 'Медь', 'Графит'] : ['Chrome', 'Copper', 'Graphite'];
  const controls = useRef({ finish, frozen: paused || reel });

  useEffect(() => {
    controls.current = { finish, frozen: paused || reel };
    scene.current?.change(finish, paused || reel);
  }, [finish, paused, reel]);

  useEffect(() => {
    const node = canvas.current!;
    const area = hero.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let version = 0;
    const sync = async () => {
      const id = ++version;
      scene.current?.dispose();
      scene.current = null;
      delete node.dataset.ready;
      mirror.current?.getContext('2d')?.clearRect(0, 0, 360, 108);
      setStaticOnly(true);
      if (motion.matches || connection?.saveData || !('ResizeObserver' in window) || !('IntersectionObserver' in window)) return;
      try {
        const { mountSculpture } = await import('./sculpture');
        if (id !== version || !node.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })) return;
        scene.current = mountSculpture(node, area, mirror.current!);
        scene.current.change(controls.current.finish, controls.current.frozen);
        setStaticOnly(false);
      } catch {
        delete node.dataset.ready;
      }
    };
    const lost = (e: Event) => {
      e.preventDefault();
      mirror.current?.getContext('2d')?.clearRect(0, 0, 360, 108);
      delete node.dataset.ready;
      setStaticOnly(true);
    };
    void sync();
    node.addEventListener('webglcontextlost', lost);
    node.addEventListener('webglcontextrestored', sync);
    motion.addEventListener('change', sync);
    return () => {
      version++;
      scene.current?.dispose();
      node.removeEventListener('webglcontextlost', lost);
      node.removeEventListener('webglcontextrestored', sync);
      motion.removeEventListener('change', sync);
    };
  }, []);

  return (
    <section className="ae-hero" id="top" ref={hero} aria-labelledby="artist">
      <picture className="ae-sky">
        <source media="(max-width: 700px)" srcSet="/artist/alpine-small.webp" />
        <Image src="/artist/alpine.webp" alt="" width={1774} height={887} fetchPriority="high" loading="eager" unoptimized />
      </picture>
      <ArtistNavigation />
      <div className="ae-mast">
        <p>{ru ? 'Независимый CG-художник' : 'Independent CG Artist'}</p>
        <h1 id="artist">{ru ? 'Андрей Епов' : 'Andrey Epov'}</h1>
      </div>
      <div className="ae-object" aria-hidden="true">
        <canvas ref={canvas} className="ae-cast" />
        <Image src={'/artist/cast-' + finish + '.webp'} alt="" width={940} height={940}
          unoptimized loading="eager" className="ae-still" />
      </div>
      <canvas width={360} height={108} ref={mirror} className="ae-reflection" aria-hidden="true"
        style={{ backgroundImage: staticOnly ? 'url(/artist/cast-' + finish + '.webp)' : undefined }} />
      <svg className="ae-birds" viewBox="0 0 1000 150" aria-hidden="true" data-paused={paused || reel}>
        <defs>
          <path id="swift" d="M0 2Q4 0 7 3Q9 0 14 0Q9 1 7.8 4.4L8.3 6L6.5 5.2L5.7 6L6 4Q4 2 0 2Z" />
        </defs>
        <g>
          <use href="#swift" transform="translate(112 40) rotate(-12) scale(1.15)" />
          <use href="#swift" transform="translate(141 52) rotate(20) scale(.8)" />
          <use href="#swift" transform="translate(166 33) rotate(-18) scale(.62)" />
          <use href="#swift" transform="translate(181 43) rotate(14) scale(.46)" />
        </g>
        <g>
          <use href="#swift" transform="translate(768 41) rotate(21) scale(.73)" />
          <use href="#swift" transform="translate(791 30) rotate(-9)" />
          <use href="#swift" transform="translate(812 44) rotate(-28) scale(.53)" />
        </g>
      </svg>
      <div className="ae-tools">
        <button className="ae-reel" type="button" aria-haspopup="dialog" onClick={() => setReel(true)}>
          <span className="ae-thumb">
            <Image src="/works/thyname-animation/16.png" alt="" width={184} height={112} />
            <Play size={17} fill="currentColor" aria-hidden />
          </span>
          <span>{ru ? 'Смотреть шоурил' : 'Play showreel'}<small>00:35</small></span>
        </button>
        <a href="#works" className="ae-down" aria-label={ru ? 'К проектам' : 'Selected work'}>
          <ArrowDown size={22} strokeWidth={1.4} aria-hidden />
        </a>
        <div className="ae-finishes">
          <div aria-live="polite" className="ae-label">{names[finish]}</div>
          <div role="group" aria-label={ru ? 'Материал' : 'Material'}>
            {names.map((name, i) => <button key={name} type="button" onClick={() => setFinish(i)}
              aria-label={name} aria-pressed={finish === i} title={name}><span /></button>)}
            {!staticOnly && <button type="button" className="ae-pause" onClick={() => setPaused(!paused)}
              aria-label={paused ? (ru ? 'Включить движение' : 'Play motion') : (ru ? 'Пауза' : 'Pause motion')}>
              {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
            </button>}
          </div>
        </div>
      </div>
      {reel && <ShowreelModal open onClose={() => setReel(false)} />}
    </section>
  );
}
