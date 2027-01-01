import { Gift, ShieldCheck, Sparkles, Truck } from 'lucide-react';

const ITEMS = [
  { Icon: Truck, title: 'Complimentary shipping', desc: 'On orders over Rs 5,000' },
  { Icon: ShieldCheck, title: 'Authentic guarantee', desc: '100% genuine product' },
  { Icon: Sparkles, title: 'Rare essences', desc: 'Sourced with intention' },
  { Icon: Gift, title: 'Signature gift wrap', desc: 'On every order' },
];

/** A moving band of promises; it stops under the pointer, and stands still with reduced motion. */
export default function TrustStrip() {
  return (
    <section aria-label="Our promises" className="on-dark overflow-hidden bg-[var(--brand-secondary)] py-6 text-[var(--brand-primary)]">
      <div className="flex w-max animate-[kx-flow_30s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className={`flex shrink-0 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center ${copy ? 'motion-reduce:hidden' : ''}`}>
            {ITEMS.map(({ Icon, title, desc }) => (
              <li key={title} className="flex shrink-0 items-center gap-4 px-8 py-2">
                <Icon aria-hidden size={30} strokeWidth={1.4} />
                <span>
                  <span className="block font-display text-2xl sm:text-3xl">{title}</span>
                  <span className="block text-xs">{desc}</span>
                </span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
