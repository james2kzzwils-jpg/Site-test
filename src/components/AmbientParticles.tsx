'use client';

import dynamic from 'next/dynamic';
import { useMediaQuery } from './useMediaQuery';
import type { ComponentProps } from 'react';
export type { HighlightRect } from './AmbientParticlesLayer';

const Layer = dynamic(() => import('./AmbientParticlesLayer'), { ssr: false });

export default function AmbientParticles(props: ComponentProps<typeof Layer>) {
  const enabled = useMediaQuery('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
  return enabled ? <Layer {...props} /> : null;
}
