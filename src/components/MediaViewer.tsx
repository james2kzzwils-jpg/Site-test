'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import Image from 'next/image';
import { useLanguage } from '@/i18n/LanguageContext';
import films from '@/lib/masters.json';

type Film = (typeof films)[number];

// Mount only after a click. No master URL goes into an idle <video> or preload.
function Viewer({ label, close, children }: { label: string; close: () => void; children: ReactNode }) {
  const ru = useLanguage().locale === 'ru';
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const background = Array.from(document.querySelectorAll('video')).filter(
      v => !el.contains(v) && !v.paused
    );
    background.forEach(v => v.pause());
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = previous;
      for (const video of background) {
        const rect = video.getBoundingClientRect();
        if (video.isConnected && rect.top < innerHeight && rect.bottom > 0 && !document.hidden) {
          video.play().catch(() => {});
        }
      }
    };
  }, []);

  return createPortal(
    <dialog ref={dialog} aria-label={label} data-lenis-prevent=""
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === dialog.current) close(); }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none cursor-auto flex-col gap-3 overflow-auto bg-[#080808] p-3 text-white open:flex sm:p-5 [&_button]:cursor-pointer">
      <div className="mx-auto flex w-full max-w-[1900px] shrink-0 items-center justify-between gap-4">
        <h2 className="pl-2 font-mono text-xs uppercase tracking-widest">{label}</h2>
        <button type="button" onClick={close} aria-label={ru ? 'Закрыть' : 'Close'}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-white/25 hover:border-accent hover:text-accent">
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>,
    document.body
  );
}

function Cinema({ initial, close }: { initial: Film; close: () => void }) {
  const ru = useLanguage().locale === 'ru';
  const [film, setFilm] = useState(initial);
  const [master, setMaster] = useState(true);
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const position = useRef({ time: 0, muted: true, playing: true, volume: 1 });
  const title = ru ? film.ru : film.en;
  const mb = ru ? 'МБ' : 'MB';

  function select(next: Film, high: boolean) {
    if (next === film && high === master) return;
    const video = videoRef.current;
    if (video) {
      position.current = {
        time: next === film ? video.currentTime : 0,
        muted: video.muted,
        volume: video.volume,
        playing: next !== film || !video.paused || !!video.error,
      };
    }
    setFilm(next);
    setMaster(high);
    setError('');
  }

  return (
    <Viewer label={title + ' · ' + (master ? film.size : 'HD')} close={close}>
      <video key={master ? film.src : film.web} ref={videoRef}
        src={master ? film.src : film.web} poster={film.poster}
        className="mx-auto min-h-32 w-full flex-1 bg-black object-contain"
        controls playsInline loop muted preload="auto" aria-label={title}
        onLoadedMetadata={event => {
          const player = event.currentTarget;
          const saved = position.current;
          player.muted = saved.muted;
          player.volume = saved.volume;
          if (saved.time > 0 && saved.time < player.duration) player.currentTime = saved.time;
          if (saved.playing) player.play().catch(() => { /* Native play remains available. */ });
        }}
        onError={() => {
          if (master) {
            select(film, false);
            setError(ru ? 'Оригинал недоступен. Открыта версия HD.' : 'Master unavailable. Switched to HD.');
          } else {
            setError(ru ? 'Не удалось загрузить ролик.' : 'Could not load the video.');
          }
        }}
      />
      {error && <p role="status" className="text-center text-sm">{error}</p>}
      <div className="mx-auto flex w-full max-w-[1500px] shrink-0 flex-wrap items-center justify-center gap-3 pb-2 md:justify-between">
        <div className="flex flex-wrap justify-center gap-x-1 gap-y-0" role="group" aria-label={ru ? 'Ролики' : 'Films'}>
          {films.map(item => (
            <button key={item.src} type="button" aria-pressed={film === item}
              onClick={() => select(item, master)}
              className="min-h-11 border-b border-transparent px-2 text-sm text-white/70 hover:text-white aria-pressed:border-accent aria-pressed:text-white sm:px-4">
              {ru ? item.ru : item.en}
            </button>
          ))}
        </div>
        <div role="group" aria-label={ru ? 'Качество' : 'Quality'}
          className="flex rounded-full border border-white/25 p-1 font-mono text-xs">
          {[false, true].map(high => (
            <button type="button" key={String(high)} aria-pressed={master === high}
              className="min-h-10 rounded-full px-4 text-white/75 hover:text-white aria-pressed:bg-accent aria-pressed:text-black"
              onClick={() => select(film, high)}>
              {high ? `${film.label} · ${film.mb} ${mb}` : 'HD'}
            </button>
          ))}
        </div>
      </div>
    </Viewer>
  );
}

const corner = 'absolute right-3 top-3 inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full border border-white/30 bg-black/75 px-3 font-mono text-xs text-white hover:border-accent hover:text-accent';

export function MasterButton({ source, compact = false, portrait = false }: {
  source?: string; compact?: boolean; portrait?: boolean;
}) {
  const ru = useLanguage().locale === 'ru';
  const [open, setOpen] = useState(false);
  const film = source ? films.find(item => item.web === source) : films[portrait ? 1 : 0];
  if (!film) return null;
  const label = (ru ? 'Смотреть в ' : 'Watch in ') + film.label;
  return (
    <>
      <button type="button" data-cursor="hover" aria-haspopup="dialog"
        aria-label={`${label} · ${ru ? film.ru : film.en} · ${film.size} · ${film.mb} ${ru ? 'МБ' : 'MB'}`}
        title={`${film.size} · ${film.mb} ${ru ? 'МБ' : 'MB'}`}
        onClick={() => setOpen(true)}
        className={source ? corner : 'inline-flex min-h-11 items-center gap-2 rounded-full border border-accent/60 bg-black/65 px-4 font-mono text-[11px] uppercase tracking-widest text-accent hover:bg-accent hover:text-black'}>
        {source || compact ? film.label : label}
        {!source && !compact && <span>· {film.mb} {ru ? 'МБ' : 'MB'}</span>}
        <ArrowUpRight size={15} aria-hidden="true" />
      </button>
      {open && <Cinema initial={film} close={() => setOpen(false)} />}
    </>
  );
}

export function FullFrame({ src, alt, width, height }: {
  src: string; alt: string; width: number; height: number;
}) {
  const ru = useLanguage().locale === 'ru';
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" className={corner} data-cursor="hover"
        aria-label={(ru ? 'Открыть кадр ' : 'Open still ') + width + ' × ' + height}
        onClick={() => { setZoom(false); setOpen(true); }}>
        <ZoomIn size={16} />
      </button>
      {open && (
        <Viewer label={`${alt} · ${width} × ${height}`} close={() => setOpen(false)}>
          <div className="min-h-0 flex-1 overflow-auto" tabIndex={0}>
            <Image unoptimized src={src} alt={alt} width={width} height={height} loading="eager"
              className={zoom ? 'mx-auto max-w-none' : 'mx-auto h-full w-full object-contain'} />
          </div>
          <button type="button" onClick={() => setZoom(!zoom)}
            className="mx-auto flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/30 px-5 font-mono text-xs hover:text-accent">
            {zoom ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
            {zoom ? (ru ? 'Вместить' : 'Fit') : '100%'}
          </button>
        </Viewer>
      )}
    </>
  );
}
