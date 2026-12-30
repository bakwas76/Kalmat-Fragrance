import { Link } from 'react-router-dom';
import { BRAND } from '@/lib/constants';

const STEPS = [
  'Browse by fragrance family (oud, rose or amber) and pick your scent.',
  'Order online with cash on delivery or card payment.',
  'We handcraft, gift-wrap, and dispatch with a trackable courier link.',
  'Not satisfied? Return within 7 days, no questions asked.',
];

/** Deliberately still: this is reference text. */
export default function OrderingInfo() {
  return (
    <section className="kx-section-sm border-y border-gold/25">
      <div className="kx-container grid gap-12 lg:grid-cols-3">
        <p className="font-display text-xl leading-snug text-charcoal sm:text-2xl">
          In short: Kalmat Fragrance is a Pakistan-based perfume house that handcrafts oud, rose, and amber perfumes for daily wear, a special occasion, or a gift, delivered nationwide with cash on delivery or card payment.
        </p>
        <div>
          <h3 className="font-display text-2xl text-gold">How ordering works</h3>
          <ol className="mt-4 space-y-3">
            {STEPS.map((step, i) => (
              <li key={step} className="flex gap-3 text-sm leading-relaxed text-ink-soft">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-charcoal text-[11px] text-ivory">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3 className="font-display text-2xl text-gold">Why shoppers trust us</h3>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            A 100% authentic guarantee on every bottle, backed by real verified-buyer reviews. Reach a real person any time at {BRAND.phone} or {BRAND.email}. Every order is trackable end to end from our{' '}
            <Link to="/track-order" className="text-gold underline underline-offset-2">Track Order</Link> page.
          </p>
        </div>
      </div>
    </section>
  );
}
