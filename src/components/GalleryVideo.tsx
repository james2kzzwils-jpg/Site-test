'use client';

import { useEffect, useRef } from 'react';

import gallery from '@/lib/gallery.json';

// Keep full-length films on the poster until the viewer presses Play.
const AUTO_PLAY_LIMIT = 10_000_000;

export default function GalleryVideo({ src, className }: { src: string; className: string }) {
  const frame = gallery[src as keyof typeof gallery];
  const autoPlay = frame && 'bytes' in frame && frame.bytes < AUTO_PLAY_LIMIT;
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    let pausedByViewer = false;
    let poster: HTMLImageElement | undefined;
    const loadPoster = () => {
      if (!frame || poster || video.readyState >= 2) return;
      // Decode off screen so the embedded 96 px preview never flashes black.
      poster = new Image();
      poster.onload = () => {
        if (poster && video.readyState < 2) video.poster = poster.src;
      };
      poster.src = '/posters' + src.replace(/\.mp4$/, '.webp');
    };
    const pause = () => {
      if (visible && !document.hidden && !video.ended) pausedByViewer = true;
    };
    const play = () => { pausedByViewer = false; };
    const sync = () => {
      if (!visible || document.hidden) {
        video.pause();
        return;
      }
      loadPoster();
      if (!video.hasAttribute('src')) video.src = src;
      if (!autoPlay || motion.matches || connection?.saveData || pausedByViewer) return;
      video.play().catch(() => { /* Native controls remain available. */ });
    };
    // Only warm the still on approach. No MP4 requests until visible.
    const nearby = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.hidden || connection?.saveData) return;
      nearby.disconnect();
      loadPoster();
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
      if (poster) poster.onload = null;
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
  }, [src, frame, autoPlay]);

  return (
    <video ref={ref} poster={frame?.preview} width={frame?.width} height={frame?.height} className={className} controls loop muted playsInline preload="none"
      style={className.includes('h-auto') && frame ? { aspectRatio: `auto ${frame.width} / ${frame.height}` } : undefined} />
  );
}
