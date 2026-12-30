import { useRef } from 'react';
import { gsap, useMotion } from '@/lib/motion';

const NOTES = [
  { name: 'Top notes', desc: 'The first impression: bright citrus and spice that opens the composition.', examples: 'Bergamot · Saffron · Pink Pepper', width: 'md:w-[56%]' },
  { name: 'Heart notes', desc: 'The soul of the fragrance: rich florals and resins that define its character.', examples: 'Rose · Oud · Jasmine', width: 'md:w-[78%]' },
  { name: 'Base notes', desc: 'The lasting memory: warm woods, amber and musk that linger on skin.', examples: 'Sandalwood · Amber · Leather', width: 'md:w-full' },
];

/** Motion: the pyramid fills layer by layer as you scroll, the way a scent unfolds. */
export default function ScentNotes() {
  const root = useRef<HTMLElement>(null);
  useMotion(root, () => {
    gsap.from('[data-fill]', {
      scaleX: 0,
      ease: 'none',
      stagger: 0.6,
      scrollTrigger: { trigger: '[data-pyramid]', start: 'top 80%', end: 'bottom 65%', scrub: 0.5 },
    });
  });

  return (
    <section ref={root} className="on-dark kx-wine kx-section">
      <div className="kx-container text-center">
        <h2 className="kx-title text-ivory">How a perfume unfolds</h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ivory/80">Every great fragrance opens in three movements.</p>
        <ol data-pyramid className="mx-auto mt-12 flex max-w-4xl flex-col items-center gap-3">
          {NOTES.map((n) => (
            <li key={n.name} className={`relative w-full border border-ivory/25 px-5 py-7 ${n.width}`}>
              <span data-fill aria-hidden className="absolute inset-0 bg-gold" />
              <span className="relative block">
                <h3 className="font-display text-3xl">{n.name}</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-ivory/90">{n.desc}</p>
                <p className="mt-3 text-xs tracking-[0.12em] text-ivory">{n.examples}</p>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-xs text-ivory/70">
          Source:{' '}
          <a href="https://en.wikipedia.org/wiki/Perfume" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            the classic top/heart/base fragrance pyramid
          </a>{' '}
          used across the perfumery industry.
        </p>
      </div>
    </section>
  );
}
