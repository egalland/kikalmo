'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { FRESCO_ART } from '../../lib/fresco-art';

export default function FrescoMinimap({ viewport, overview }: {
  viewport: RefObject<HTMLDivElement | null>;
  overview: boolean;
}) {
  const minimap = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const scrollport = viewport.current;
    const map = minimap.current;
    const stage = scrollport?.firstElementChild;
    if (!scrollport || !map || !stage || overview) return;

    function sync() {
      if (!scrollport || !map) return;
      const { clientWidth, scrollWidth, scrollLeft } = scrollport;
      if (clientWidth === 0 || scrollWidth <= clientWidth + 1) {
        map.hidden = true;
        return;
      }
      // Both the thumbnail and the scrollable scene share the same proportions.
      const left = Math.min(Math.max(0, scrollLeft), scrollWidth - clientWidth);
      map.style.setProperty('--fresco-map-left', (left / scrollWidth * 100) + '%');
      map.style.setProperty('--fresco-map-width', (clientWidth / scrollWidth * 100) + '%');
      map.hidden = false;
    }

    let frame: number | undefined;
    function schedule() {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        sync();
      });
    }
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    resize?.observe(scrollport);
    resize?.observe(stage);
    scrollport.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    sync();
    schedule();

    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      resize?.disconnect();
      scrollport.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [viewport, overview]);

  if (overview) return null;
  return (
    <span className="fresco-minimap" ref={minimap} hidden aria-hidden="true">
      <img src={FRESCO_ART} alt="" width="1672" height="941" draggable={false} />
      <span className="fresco-minimap-window" />
    </span>
  );
}
