'use client';

import { useEffect, useRef } from 'react';

import gallery from '@/lib/gallery.json';

export default function GalleryVideo({ src, className }: { src: string; className: string }) {
  const frame = gallery[src as keyof typeof gallery];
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
    // Keep the inline poster until the clip reaches the viewport.
    const nearby = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.hidden || motion.matches || connection?.saveData) return;
      nearby.disconnect();
      if (!video.hasAttribute('src')) {
        video.preload = 'metadata';
        video.src = src;
      }
    }, { rootMargin: '480px 0px' });
    nearby.observe(video);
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
      nearby.disconnect();
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', preferenceChanged);
      video.removeEventListener('pause', pause);
      video.removeEventListener('play', play);
      video.pause();
      video.preload = 'none';
      video.removeAttribute('src');
      video.load();
    };
  }, [src]);

  return (
    <video ref={ref} poster={frame?.preview} width={frame?.width} height={frame?.height} className={className} controls loop muted playsInline preload="none"
      style={className.includes('h-auto') && frame ? { aspectRatio: `auto ${frame.width} / ${frame.height}` } : undefined} />
  );
}
