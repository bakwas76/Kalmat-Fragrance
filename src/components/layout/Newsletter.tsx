import { useRef, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { gsap, SplitText, useMotion } from '@/lib/motion';

interface Props {
  email: string;
  busy: boolean;
  onEmail: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
}

/** Motion: the citron surface unrolls and the headline assembles letter by letter. */
export default function Newsletter({ email, busy, onEmail, onSubmit }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useMotion(root, () => {
    const split = new SplitText('[data-nl-title]', { type: 'words,chars' });
    gsap
      .timeline({ scrollTrigger: { trigger: root.current, start: 'top 80%' } })
      .from('[data-nl-surface]', { scaleY: 0, transformOrigin: 'top', duration: 0.9, ease: 'power4.inOut' })
      .from(split.chars, { opacity: 0, rotateX: -90, duration: 0.5, stagger: 0.022, ease: 'power2.out' }, 0.45);
    return () => split.revert();
  });

  return (
    <div ref={root} className="relative text-charcoal">
      <div data-nl-surface aria-hidden className="absolute inset-0 bg-ivory" />
      <div className="kx-container relative grid items-end gap-8 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <h2 data-nl-title className="kx-title text-charcoal">Join the inner circle</h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft">Private previews, rare compositions and the stories behind every scent.</p>
        </div>
        <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="kx-field-label">Email address</span>
            <input type="email" required value={email} onChange={(e) => onEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className="kx-input" />
          </label>
          <button type="submit" disabled={busy} className="kx-btn-solid">
            {busy ? 'Joining…' : 'Subscribe'} <ArrowRight size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
