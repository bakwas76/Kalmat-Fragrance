import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Review } from '@/types';
import RatingMeter from '../RatingMeter';
import { gsap, useMotion } from '@/lib/motion';

export type Reviewers = Record<string, { full_name: string; avatar_url: string | null }>;

const TONES = [
  'on-dark kx-wine text-ivory',
  'border border-gold/30 bg-[var(--brand-primary)] text-charcoal',
  'border border-gold/30 bg-ivory text-charcoal',
];
const ARROW = 'grid h-12 w-12 place-items-center rounded-full border border-gold text-gold transition-colors hover:bg-gold hover:text-ivory';

/** A small pile of handwritten-feeling notes: swipe or press to send the top one to the back. */
export default function Reviews({ reviews, reviewers }: { reviews: Review[]; reviewers: Reviewers }) {
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);
  const root = useRef<HTMLElement>(null);

  useMotion(
    root,
    (el) => {
      gsap.from('[data-deck]', { y: 60, rotate: -4, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 75%' } });
    },
    [reviews.length],
  );

  const n = reviews.length;
  if (!n) return null;
  const go = (step: number) => setIndex((i) => (i + step + n) % n);

  return (
    <section ref={root} className="kx-section overflow-clip" aria-roledescription="carousel" aria-label="Customer reviews">
      <div className="kx-container grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="text-center lg:text-left">
          <h2 className="kx-title text-charcoal">In their words</h2>
          {n > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4 lg:justify-start">
              <button type="button" onClick={() => go(-1)} aria-label="Previous review" className={ARROW}><ArrowLeft size={18} /></button>
              <span className="min-w-[4rem] text-center text-xs tabular-nums text-ink-soft">{(index % n) + 1} of {n}</span>
              <button type="button" onClick={() => go(1)} aria-label="Next review" className={ARROW}><ArrowRight size={18} /></button>
            </div>
          )}
        </div>

        {/* all notes share one grid cell, so the tallest sets the height and nothing jumps */}
        <div
          data-deck
          aria-live="polite"
          className="mx-auto grid w-full max-w-xl touch-pan-y select-none px-4 pb-10"
          onPointerDown={(e) => { startX.current = e.clientX; }}
          onPointerUp={(e) => {
            const dx = startX.current === null ? 0 : e.clientX - startX.current;
            startX.current = null;
            if (n > 1 && Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}
          onPointerCancel={() => { startX.current = null; }}
        >
          {reviews.map((rev, i) => {
            const depth = (i - index + n) % n; // 0 is the note on top
            const who = rev.user_id ? reviewers[rev.user_id] : undefined;
            const name = who?.full_name || rev.author_name;
            return (
              <figure
                key={rev.id}
                aria-hidden={depth > 0}
                className={`col-start-1 row-start-1 flex min-h-[340px] flex-col rounded-[28px] p-7 shadow-[0_18px_40px_rgb(0_0_0/0.14)] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none sm:p-10 ${TONES[i % TONES.length]}`}
                style={{
                  zIndex: n - depth,
                  transform: `translate(${depth ? (depth % 2 ? 14 : -14) : 0}px, ${depth * 16}px) rotate(${depth ? (depth % 2 ? 3.5 : -3.5) : 0}deg) scale(${1 - depth * 0.04})`,
                }}
              >
                <RatingMeter rating={rev.rating} size={16} tone={i % TONES.length === 0 ? 'light' : 'dark'} />
                {rev.title && <h3 className="mt-5 font-display text-2xl">{rev.title}</h3>}
                <blockquote className="mt-4 break-words text-lg leading-relaxed sm:text-2xl">“{rev.comment}”</blockquote>
                <figcaption className="mt-auto flex items-center gap-3 pt-8">
                  <span className="grid h-14 w-12 shrink-0 place-items-center overflow-hidden rounded-b-md rounded-t-full border border-current font-brand text-2xl">
                    {who?.avatar_url ? <img src={who.avatar_url} alt="" draggable={false} className="h-full w-full object-cover" /> : (name || 'C').charAt(0).toUpperCase()}
                  </span>
                  <span>
                    <span className="block font-brand text-2xl leading-tight">{name}</span>
                    <span className="block text-xs opacity-70">Verified Buyer</span>
                  </span>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
