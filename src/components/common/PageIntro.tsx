import { useRef, type ReactNode } from 'react';
import { gsap, SplitText, useMotion } from '../../lib/motion';

export type IntroVariant = 'columns' | 'letters' | 'arch' | 'rule' | 'center';

interface Props {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  variant?: IntroVariant;
  tone?: 'light' | 'wine';
  className?: string;
}

/** Page header with one distinct entrance per variant, so pages don't all animate alike. */
export default function PageIntro({ eyebrow, title, children, variant = 'columns', tone = 'light', className = '' }: Props) {
  const ref = useRef<HTMLElement>(null);

  useMotion(ref, (root) => {
    const h1 = root.querySelector('h1')!;
    const eyebrowEl = root.querySelector('[data-eyebrow]');
    const body = root.querySelector('[data-body]');
    const tl = gsap.timeline({ defaults: { ease: 'expo.out', duration: 0.9 } });
    let split: SplitText | undefined;

    if (variant === 'columns') {
      split = new SplitText(h1, { type: 'words', mask: 'words' });
      tl.from(eyebrowEl, { autoAlpha: 0, x: -24 })
        .from(split.words, { yPercent: 110, stagger: 0.06 }, 0.05)
        ;
      if (body) tl.from(body, { autoAlpha: 0, x: 32 }, 0.25);
    } else if (variant === 'letters') {
      split = new SplitText(h1, { type: 'words,chars' });
      tl.from(split.chars, { autoAlpha: 0, rotateX: -80, yPercent: 40, transformOrigin: '50% 100%', stagger: 0.035 })
        .from(eyebrowEl, { autoAlpha: 0, letterSpacing: '0.7em' }, 0.2);
      if (body) tl.from(body, { autoAlpha: 0 }, 0.5);
    } else if (variant === 'arch') {
      tl.from('[data-arch]', { clipPath: 'inset(100% 0 0 0)', duration: 1.2, stagger: 0.12, ease: 'power4.inOut' })
        .from(h1, { autoAlpha: 0, scale: 1.08 }, 0.5)
        .from([eyebrowEl, body].filter(Boolean), { autoAlpha: 0, y: 14, stagger: 0.1 }, 0.7);
    } else if (variant === 'rule') {
      tl.from('[data-rule]', { scaleX: 0, transformOrigin: 'left', ease: 'power4.inOut' })
        .from(h1, { clipPath: 'inset(0 100% 0 0)' }, 0.2)
        .from([eyebrowEl, body].filter(Boolean), { autoAlpha: 0, stagger: 0.1 }, 0.5);
    } else {
      tl.from(eyebrowEl, { autoAlpha: 0, scale: 0.85 })
        .from(h1, { autoAlpha: 0, filter: 'blur(10px)', letterSpacing: '0.08em' }, 0.1);
      if (body) tl.from(body, { autoAlpha: 0, y: -10 }, 0.35);
    }
    return () => split?.revert();
  }, [variant]);

  const wine = tone === 'wine';
  const centered = variant === 'letters' || variant === 'arch' || variant === 'center';

  return (
    <header ref={ref} className={`relative overflow-hidden ${wine ? 'kx-wine' : ''} ${className}`}>
      {variant === 'arch' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {['h-[92%] w-[min(92vw,720px)]', 'h-[82%] w-[min(82vw,640px)]'].map((size) => (
            <div key={size} data-arch className={`absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-full border border-b-0 border-ivory/20 ${size}`} />
          ))}
        </div>
      )}
      <div
        className={`kx-container relative ${
          centered
            ? `flex flex-col items-center justify-end text-center ${variant === 'center' ? 'py-12 lg:py-16' : 'min-h-[52svh] pb-14 pt-28 lg:pb-20'}`
            : variant === 'columns'
              ? 'grid gap-6 py-10 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16 lg:py-16'
              : 'py-10 lg:py-16'
        }`}
      >
        <div className={centered ? 'flex flex-col items-center' : ''}>
          <p data-eyebrow className={`kx-eyebrow ${wine ? '!text-[var(--brand-primary)]' : ''}`}>{eyebrow}</p>
          <h1 className={`kx-title kx-title-page mt-4 max-w-[16em] ${wine ? 'kx-citron-text' : 'text-charcoal'}`}>{title}</h1>
        </div>
        {variant === 'rule' && <div data-rule className="mt-7 h-0.5 w-full bg-gold-deep" />}
        {children && (
          <div
            data-body
            className={`text-sm font-light leading-relaxed ${wine ? 'text-ivory/90' : 'text-ink-soft'} ${
              centered ? 'mx-auto mt-6 max-w-xl' : variant === 'rule' ? 'mt-6 max-w-2xl' : 'max-w-xl lg:border-l lg:border-line lg:pl-8'
            }`}
          >
            {children}
          </div>
        )}
      </div>
    </header>
  );
}
