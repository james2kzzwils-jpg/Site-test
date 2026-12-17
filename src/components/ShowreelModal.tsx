'use client';

import { useLanguage } from '@/i18n/LanguageContext';
import { track } from '@/lib/conversions';
import { useEffect, useRef, useState, useCallback } from 'react';

// Drop your dedicated widescreen 16:9 showreel at public/showreel/showreel-16x9.mp4
// or set NEXT_PUBLIC_REEL_16X9 in .env.local. Until then, falls back to the high-res 16:9 space master.
const SHOWREEL_16X9_SRC =
  process.env.NEXT_PUBLIC_REEL_16X9 || '/works/cosmos/02.mp4';

const webReel = process.env.NEXT_PUBLIC_REEL_BASE;
const original9x16 = '/showreel/Andrey Epov Showreel.mp4';
const SHOWREEL_9X16_SRC = webReel ? webReel + '.mp4' : original9x16;

export default function ShowreelModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const ru = useLanguage().locale === 'ru';
  const played = useRef(false);
  const reached90 = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const backdropRef = useRef<HTMLDialogElement>(null);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [format, setFormat] = useState<'16:9' | '9:16'>('16:9');

  const activeSrc = format === '16:9' ? SHOWREEL_16X9_SRC : SHOWREEL_9X16_SRC;

  useEffect(() => {
    const dialog = backdropRef.current;
    if (!open || !dialog) return;
    const previous = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (open) {
      v.currentTime = 0;
      v.muted = true;
      v.play().catch(() => {});
    } else {
      v.pause();
      played.current = false;
      reached90.current = false;
    }
  }, [open, format]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === backdropRef.current) onClose();
    },
    [onClose]
  );

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    const next = !v.muted;
    v.muted = next;
    setMuted(next);
  }, []);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, []);

  return (
    <dialog
      ref={backdropRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      aria-modal="true"
      aria-label={ru ? 'Шоурил' : 'Showreel'}
      onClick={handleBackdropClick}
      className={`reel-dialog fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none items-center justify-center overflow-hidden border-0 bg-black/85 p-4 text-inherit backdrop-blur-xl open:flex backdrop:bg-transparent ${
        open
          ? 'pointer-events-auto opacity-100'
          : 'pointer-events-none opacity-0'
      }`}
      style={{ cursor: 'auto' }}
    >
      {/* Top Bar: Label + Format Toggle (16:9 / 9:16) + Close */}
      <div className="absolute inset-x-5 top-5 z-20 flex items-center justify-between gap-4 sm:inset-x-8 sm:top-7">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-white/60">
          Showreel 2026 · Andrey Epov
        </p>

        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-full border border-[var(--hairline-strong)] bg-black/60 p-1">
            {(['16:9', '9:16'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setFormat(mode)}
                className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
                  format === mode
                    ? 'bg-[var(--accent)] text-black font-medium'
                    : 'text-white/65 hover:text-white'
                }`}
                style={{ cursor: 'pointer' }}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={ru ? 'Закрыть' : 'Close'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-white/5 font-mono text-[16px] text-white/75 transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            style={{ cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Video Player Frame */}
      <div
        className={`reel-panel relative mx-auto transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
      >
        <div className="relative overflow-hidden rounded-sm border border-[var(--hairline-strong)] bg-black shadow-[0_30px_120px_rgba(0,0,0,0.8)]">
          <div
            className="relative bg-black"
            style={
              format === '16:9'
                ? { width: 'min(92vw, 1120px)', aspectRatio: '16 / 9' }
                : { width: 'min(45dvh, 86vw, 480px)', aspectRatio: '9 / 16' }
            }
          >
            <video
              key={activeSrc}
              ref={videoRef}
              className="h-full w-full object-cover"
              src={open ? activeSrc : undefined}
              poster={format === '16:9' ? '/works/cosmos/cover.webp' : undefined}
              onError={(event) => {
                const video = event.currentTarget;
                if (open && format === '9:16' && webReel && video.getAttribute('src') === SHOWREEL_9X16_SRC) {
                  video.src = original9x16;
                  video.play().catch(() => {});
                }
              }}
              muted
              loop
              playsInline
              preload="none"
              onLoadStart={() => {
                setMuted(true);
                setProgress(0);
              }}
              onPlaying={() => {
                if (!played.current) track('showreel_start');
                played.current = true;
              }}
              onTimeUpdate={() => {
                const v = videoRef.current;
                if (v && v.duration > 0) {
                  setProgress(v.currentTime / v.duration);
                  if (!reached90.current && v.currentTime >= v.duration * 0.9) {
                    reached90.current = true;
                    track('showreel_90');
                  }
                }
              }}
            />
            <button
              type="button"
              aria-label={ru ? 'Воспроизвести или приостановить' : 'Play or pause'}
              className="absolute inset-0 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--accent)]"
              onClick={togglePlay}
            />
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? (ru ? 'Включить звук' : 'Unmute') : (ru ? 'Выключить звук' : 'Mute')}
            className="absolute bottom-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-black/65 text-white/85 backdrop-blur-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            style={{ cursor: 'pointer' }}
          >
            {muted ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            )}
          </button>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[2px] bg-white/10">
            <div
              className="h-full bg-[var(--accent)]"
              style={{ width: `${Math.min(progress * 100, 100)}%` }}
            />
          </div>
        </div>
      </div>
    </dialog>
  );
}
