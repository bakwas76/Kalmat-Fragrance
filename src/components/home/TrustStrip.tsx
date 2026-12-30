import { useRef } from 'react';
import { Gift, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { gsap, useMotion } from '@/lib/motion';

const ITEMS = [
  { Icon: Truck, title: 'Complimentary shipping', desc: 'On orders over Rs 5,000' },
  { Icon: ShieldCheck, title: 'Authentic guarantee', desc: '100% genuine product' },
  { Icon: Sparkles, title: 'Rare essences', desc: 'Sourced with intention' },
  { Icon: Gift, title: 'Signature gift wrap', desc: 'On every order' },
];

/** Motion: each seal stamps in, then its wording slides out from behind it. */
export default function TrustStrip() {
  const root = useRef<HTMLElement>(null);
  useMotion(root, () => {
    gsap
      .timeline({ scrollTrigger: { trigger: root.current, start: 'top 92%' } })
      .from('[data-seal]', { scale: 0.4, rotate: -45, opacity: 0, duration: 0.6, stagger: 0.1, ease: 'back.out(1.6)' })
      .from('[data-words]', { x: -18, opacity: 0, duration: 0.6, stagger: 0.1, ease: 'expo.out' }, 0.18);
  });

  return (
    <section ref={root} aria-label="Our promises" className="border-b border-gold/25 bg-ivory">
      <ul className="kx-container grid grid-cols-2 gap-px bg-gold/20 !px-0 lg:grid-cols-4 lg:bg-transparent lg:!px-12 lg:py-9">
        {ITEMS.map(({ Icon, title, desc }) => (
          <li key={title} className="group flex flex-col items-center gap-3 bg-ivory px-3 py-7 text-center lg:flex-row lg:gap-4 lg:p-0 lg:pr-3 lg:text-left">
            <span data-seal className="grid h-14 w-12 shrink-0 place-items-center rounded-t-full border border-gold text-gold transition-colors duration-300 group-hover:bg-gold group-hover:text-ivory">
              <Icon size={20} strokeWidth={1.4} />
            </span>
            <span data-words>
              <span className="block text-sm font-medium text-charcoal">{title}</span>
              <span className="block text-xs text-ink-soft">{desc}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
