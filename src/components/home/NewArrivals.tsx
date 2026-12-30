import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Heart, Plus } from 'lucide-react';
import type { Product } from '@/types';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice } from '@/lib/format';
import { productSummary } from '@/lib/product';
import RatingMeter from '../RatingMeter';
import SectionHead from './SectionHead';
import { gsap, useMotion } from '@/lib/motion';

function ArrivalCard({ product, index }: { product: Product; index: number }) {
  const { addItem } = useCart();
  const { isWishlisted, toggle } = useWishlist();
  const { toast } = useToast();
  const [added, setAdded] = useState(false);
  const [toggling, setToggling] = useState(false);
  const { price, compareAt, sizes, soldOut } = productSummary(product);
  const wished = isWishlisted(product.id);
  const dark = index % 2 === 0;
  const href = `/product/${product.slug}`;

  const onAdd = () => {
    addItem(product, 1);
    setAdded(true);
    toast('Added to your bag');
    setTimeout(() => setAdded(false), 1600);
  };
  const onWishlist = async () => {
    setToggling(true);
    await toggle(product);
    setToggling(false);
  };

  return (
    // each card pins a little lower than the one before, so the pile stays visible
    <li
      className="sticky has-[:focus-visible]:z-10 [@media(max-height:560px)]:static"
      style={{ top: `calc(var(--header-h, 80px) + ${16 + index * 14}px)` }}
    >
      <article
        className={`flex h-[calc(100svh-var(--header-h,80px)-72px)] max-h-[640px] min-h-[520px] flex-col overflow-hidden rounded-[28px] shadow-[0_-10px_30px_rgb(0_0_0/0.14)] md:grid md:grid-cols-2 md:grid-rows-1 ${dark ? 'on-dark kx-wine text-ivory' : 'border border-gold/30 bg-[var(--brand-primary)] text-charcoal'}`}
      >
        <Link to={href} tabIndex={-1} aria-hidden className={`relative block min-h-0 flex-1 overflow-hidden bg-ivory-3 ${dark ? '' : 'md:order-last'}`}>
          {product.image_url ? (
            <>
              {/* the whole photograph, whatever its shape; a blurred copy fills the space around it */}
              <img src={product.image_url} alt="" aria-hidden loading="lazy" decoding="async" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
              <img src={product.image_url} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain" />
            </>
          ) : (
            <span className="grid h-full w-full place-items-center font-brand text-8xl text-gold/30">{product.brand?.charAt(0) || 'K'}</span>
          )}
        </Link>

        <div className="flex shrink-0 flex-col items-start justify-center p-5 sm:p-8 lg:p-14">
          <h3 className={`font-brand text-4xl leading-tight [text-wrap:balance] sm:text-6xl lg:text-7xl ${dark ? 'text-ivory' : 'text-gold'}`}>
            <Link to={href}>{product.name}</Link>
          </h3>
          <p className="mt-2 text-sm capitalize opacity-75">{sizes} · {product.gender}{soldOut ? ' · Sold out' : ''}</p>
          {product.reviews_count > 0 && (
            <div className="mt-2">
              <RatingMeter rating={product.rating} count={product.reviews_count} tone={dark ? 'light' : 'dark'} />
            </div>
          )}
          <p className="mt-3 flex items-baseline gap-3 tabular-nums">
            <span className="text-2xl font-medium">{formatPrice(price)}</span>
            {compareAt && compareAt > price ? <span className="line-through opacity-55">{formatPrice(compareAt)}</span> : null}
          </p>

          <div className="mt-4 flex items-center gap-3 md:mt-8">
            <button type="button" onClick={onAdd} disabled={soldOut || added} className={`${dark ? 'kx-btn-citron' : 'kx-btn-solid'} min-h-12 min-w-[11rem] rounded-full disabled:opacity-80`}>
              {soldOut ? 'Sold out' : added ? (<><Check size={15} /> Added</>) : (<><Plus size={15} /> Add to bag</>)}
            </button>
            <button type="button" onClick={onWishlist} disabled={toggling} aria-pressed={wished} aria-label={`${wished ? 'Remove from' : 'Add to'} wishlist: ${product.name}`} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-current transition-transform active:scale-95">
              <Heart size={17} fill={wished ? 'currentColor' : 'none'} />
            </button>
          </div>
          <Link to={href} className={`kx-arrow-link mt-2 inline-flex min-h-11 items-center md:mt-4 ${dark ? '!text-ivory' : ''}`}>
            View details <ArrowRight size={14} />
          </Link>
        </div>
      </article>
    </li>
  );
}

/** Motion: the newest bottles stack on top of each other as you scroll (CSS sticky); the heading slides in. */
export default function NewArrivals({ products }: { products: Product[] }) {
  const root = useRef<HTMLElement>(null);
  useMotion(
    root,
    (el) => {
      gsap.from('[data-title]', { xPercent: -12, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 75%' } });
    },
    [products.length],
  );

  if (!products.length) return null;
  return (
    <section ref={root} className="kx-section bg-ivory-2">
      <div className="kx-container">
        <SectionHead title="Just arrived" lead="The newest bottles on our shelf." to="/shop?sort=new" linkLabel="See new arrivals" />
        <ul className="mt-10 flex flex-col gap-8">
          {products.map((p, i) => <ArrivalCard key={p.id} product={p} index={i} />)}
        </ul>
      </div>
    </section>
  );
}
