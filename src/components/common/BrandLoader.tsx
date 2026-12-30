import { useRef } from 'react';
import { gsap, useMotion } from '@/lib/motion';
import { DROP, morphLoop } from './shapes';

/** Loading state for route and auth waits. `full` is used before the app shell exists. No artificial delay. */
export default function BrandLoader({ full = false }: { full?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useMotion(ref, (root) => {
    morphLoop(gsap.utils.toArray<SVGPathElement>('[data-shape]', root));
    gsap.to('[data-crest]', { y: -6, duration: 1.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  });

  return (
    <div ref={ref} data-loading role="status" aria-live="polite" className={`kx-wine grid place-items-center ${full ? 'min-h-[100svh]' : 'min-h-[70svh]'}`}>
      <div className="relative grid h-52 w-40 place-items-center">
        <svg viewBox="0 0 200 260" aria-hidden="true" className="absolute inset-0 h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path data-shape d={DROP} />
        </svg>
        <img data-crest src="/image.svg" alt="" className="relative mt-8 w-28" />
      </div>
      <span className="sr-only">Loading</span>
    </div>
  );
}
