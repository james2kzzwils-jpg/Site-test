'use client';

import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { useMediaQuery } from './useMediaQuery';

const DesktopScroll = dynamic(() => import('./DesktopScroll'), { ssr: false });

export default function SmoothScroll({ children }: { children: ReactNode }) {
  const enabled = useMediaQuery('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
  return <>{children}{enabled && <DesktopScroll />}</>;
}
