'use client';

import dynamic from 'next/dynamic';
import { useMediaQuery } from './useMediaQuery';

const Layer = dynamic(() => import('./AmbientMomentsLayer'), { ssr: false });

export default function AmbientMoments() {
  const enabled = useMediaQuery('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
  return enabled ? <Layer /> : null;
}
