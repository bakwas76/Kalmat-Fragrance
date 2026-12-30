import { gsap } from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';

gsap.registerPlugin(MorphSVGPlugin);

/** Loading shapes in a 200 x 260 box: a drop of scent, a flacon, the brand arch. */
export const DROP = 'M100 30C130 80 165 125 165 165C165 201 136 230 100 230C64 230 35 201 35 165C35 125 70 80 100 30Z';
export const BOTTLE = 'M100 30L118 30L118 70C150 70 160 82 160 102L160 212C160 224 150 232 138 232L62 232C50 232 40 224 40 212L40 102C40 82 50 70 82 70L82 30Z';
export const ARCH = 'M100 24C148 24 170 62 170 112L170 232L30 232L30 112C30 62 52 24 100 24Z';

/** Rotational morph keeps the outline rounded between shapes instead of folding into corners. */
export const smooth = (shape: string) => ({ shape, shapeIndex: 0, type: 'rotational' as const });

/** Endless fluid morph applied to every element matched. */
export function morphLoop(targets: Element[]) {
  const tl = gsap.timeline({ repeat: -1, defaults: { duration: 1.1, ease: 'sine.inOut' } });
  [BOTTLE, ARCH, DROP].forEach((shape) => tl.to(targets, { morphSVG: smooth(shape) }, '+=0.15'));
  return tl;
}
