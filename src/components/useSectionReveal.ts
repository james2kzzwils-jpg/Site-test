'use client';

import { useEffect, useRef, useState } from 'react';

// Small screens show the server-rendered content immediately via CSS.
// On desktop start the entrance before the section reaches the viewport.
export function useSectionReveal() {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShown(true);
      observer.disconnect();
    }, { rootMargin: '320px 0px' });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return { ref, shown };
}
