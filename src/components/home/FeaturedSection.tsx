import { useRef } from 'react';
import type { Product } from '@/types';
import ProductTile from '../ProductTile';
import SectionHead from './SectionHead';
import { gsap, useMotion } from '@/lib/motion';

/** Motion: arched frames open from the floor upward while the photograph settles. */
export default function FeaturedSection({ products }: { products: Product[] }) {
  const root = useRef<HTMLElement>(null);
  useMotion(
    root,
    (el) => {
      gsap.utils.toArray<HTMLElement>('[data-card]', el).forEach((card, i) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: 'top 85%' }, delay: (i % 4) * 0.12 });
        tl.fromTo(card.firstElementChild, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'power4.inOut', clearProps: 'clipPath' })
          .from(card.querySelector('[data-card-media]'), { scale: 1.3, duration: 1.4, ease: 'expo.out', clearProps: 'transform' }, 0.2);
      });
    },
    [products.length],
  );

  if (!products.length) return null;
  return (
    <section ref={root} className="kx-section">
      <div className="kx-container">
        <SectionHead title="Featured fragrances" lead="The compositions we would hand you first." to="/shop" linkLabel="Shop all" />
        <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-7 lg:grid-cols-4">
          {products.map((p, i) => (
            <div key={p.id} className={i % 2 ? 'lg:mt-20' : ''}>
              <ProductTile product={p} shape="arch" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
