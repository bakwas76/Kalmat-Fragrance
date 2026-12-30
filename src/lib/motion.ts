import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { isCovered } from './splash';
import type { DependencyList, RefObject } from 'react';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
// behind the loader a reload must open at the top; ScrollTrigger manages scrollRestoration, so tell it
if (isCovered()) ScrollTrigger.clearScrollMemory('manual');

export const EASE = { out: 'expo.out', inOut: 'power4.inOut', soft: 'power2.out' } as const;

/**
 * Scoped GSAP setup that only runs when the visitor allows motion.
 * Everything created inside is reverted on unmount / dependency change,
 * so content is always fully visible with reduced motion.
 */
export function useMotion(
  scope: RefObject<HTMLElement>,
  setup: (root: HTMLElement) => void | (() => void),
  dependencies: DependencyList = [],
) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (scope.current) return setup(scope.current);
      });
      return () => mm.revert();
    },
    { scope, dependencies: [...dependencies], revertOnUpdate: true },
  );
}

export { gsap, ScrollTrigger, SplitText, useGSAP };
