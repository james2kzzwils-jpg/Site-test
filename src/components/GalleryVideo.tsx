'use client';

import { useEffect, useRef } from 'react';

// Keep the gallery layout stable before metadata arrives.
function ratio(src: string) {
  if (src.includes('/cosmos/')) return '1 / 1';
  if (src.endsWith('/vid-01.mp4')) return '1430 / 1920';
  if (src.endsWith('/vid-04.mp4')) return '9 / 16';
  return '16 / 9';
}

export default function GalleryVideo({ src, className }: { src: string; className: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    let pausedByViewer = false;
    const pause = () => {
      if (visible && !document.hidden && !video.ended) pausedByViewer = true;
    };
    const play = () => { pausedByViewer = false; };
    const sync = () => {
      if (!visible || document.hidden) {
        video.pause();
        return;
      }
      if (!video.hasAttribute('src')) video.src = src;
      if (motion.matches || connection?.saveData || pausedByViewer) return;
      video.play().catch(() => { /* Native controls remain available. */ });
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const preferenceChanged = () => {
      if (motion.matches) video.pause();
      else sync();
    };
    video.addEventListener('pause', pause);
    video.addEventListener('play', play);
    observer.observe(video);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', preferenceChanged);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', preferenceChanged);
      video.removeEventListener('pause', pause);
      video.removeEventListener('play', play);
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [src]);

  return (
    <video ref={ref} className={className} controls loop muted playsInline preload="none"
      style={className.includes('h-auto') ? { aspectRatio: 'auto ' + ratio(src) } : undefined} />
  );
}
