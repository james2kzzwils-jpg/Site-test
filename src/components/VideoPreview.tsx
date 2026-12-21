'use client';

import { useEffect, useRef } from 'react';

export default function VideoPreview({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    const sync = () => {
      if (!visible || document.hidden || !motion.matches || connection?.saveData) {
        video.pause();
        video.style.opacity = '0';
        return;
      }
      if (!video.src) video.src = src;
      video.play().catch(() => { video.style.opacity = '0'; });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.35;
      sync();
    }, { threshold: 0.35 });
    observer.observe(video);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
      video.pause();
    };
  }, [src]);
  return <video ref={ref} muted playsInline loop preload="none" aria-hidden="true"
    onPlaying={e => { e.currentTarget.style.opacity = '1'; }}
    className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500" />;
}
