import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Heart, Plus } from 'lucide-react';
import type { Product } from '@/types';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice } from '@/lib/format';
import { productSummary } from '@/lib/product';
import RatingMeter from '../RatingMeter';
import SectionHead from './SectionHead';
import DepthCarousel from '@/components/reactbits/DepthCarousel';
import { gsap, useMotion } from '@/lib/motion';

const NARROW = '(max-width: 767px)';
const ROUND = 'grid h-12 w-12 shrink-0 place-items-center rounded-full border border-ivory/35 text-ivory transition-[background-color,transform] duration-150 hover:bg-ivory/10 active:scale-95';

/**
 * A spotlight stage: one best seller stands in front with everything needed to
 * buy it, the rest wait behind it and in the row of arches underneath.
 */
export default function BestSellers({ products }: { products: Product[] }) {
  const root = useRef<HTMLElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { isWishlisted, toggle } = useWishlist();
  const { toast } = useToast();
  const [index, setIndex] = useState(0);
  const [added, setAdded] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);

  useEffect(() => {
    const query = window.matchMedia(NARROW);
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const current = Math.min(index, Math.max(products.length - 1, 0));
  const product = products[current];

  // keep the chosen arch visible in the row without scrolling the page
  useEffect(() => {
    const row = rail.current;
    const item = row?.children[current] as HTMLElement | undefined;
    if (row && item) row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.clientWidth) / 2, behavior: 'smooth' });
  }, [current]);

  useMotion(
    root,
    () => {
      if (!products.length) return;
      gsap.from('[data-line]', { y: 22, autoAlpha: 0, duration: 0.45, stagger: 0.06, ease: 'power3.out' });
    },
    [current, products.length],
  );

  if (!product) return null;

  const { price, compareAt, sizes, soldOut } = productSummary(product);
  const wished = isWishlisted(product.id);
  const go = (step: number) => setIndex((current + step + products.length) % products.length);
  const open = (i: number) => navigate(`/product/${products[i].slug}`);

  const onAdd = () => {
    if (soldOut) return;
    addItem(product, 1);
    setAdded(product.id);
    toast('Added to your bag');
    setTimeout(() => setAdded(null), 1600);
  };
  const onWishlist = async () => {
    setToggling(true);
    await toggle(product);
    setToggling(false);
  };

  return (
    <section ref={root} className="on-dark kx-wine overflow-hidden kx-section">
      <div className="kx-container">
        <SectionHead title="Best sellers" to="/shop?sort=best" linkLabel="View all" tone="light" />

        <div className="mt-8 grid items-center gap-6 md:grid-cols-2 md:gap-10">
          <div className="h-[390px] min-w-0 md:h-[540px]">
            <DepthCarousel
              items={products.map((p) => ({ key: p.id, image: p.image_url, alt: p.name }))}
              index={current}
              onIndexChange={setIndex}
              onOpen={open}
              cardWidth={narrow ? 250 : 340}
              cardHeight={narrow ? 350 : 490}
              spread={narrow ? 34 : 64}
            />
          </div>

          <div className="min-w-0 text-center md:text-left" aria-live="polite">
            <h3 data-line className="font-brand text-5xl leading-tight text-ivory [text-wrap:balance] lg:text-7xl">{product.name}</h3>
            <p data-line className="mt-2 text-sm capitalize text-ivory/70">{sizes} · {product.gender}{soldOut ? ' · Sold out' : ''}</p>
            {product.reviews_count > 0 && (
              <div data-line className="mt-3 flex justify-center md:justify-start">
                <RatingMeter rating={product.rating} count={product.reviews_count} tone="light" />
              </div>
            )}
            <p data-line className="mt-4 flex items-baseline justify-center gap-3 tabular-nums md:justify-start">
              <span className="text-2xl font-medium text-ivory">{formatPrice(price)}</span>
              {compareAt && compareAt > price ? <span className="text-base text-ivory/55 line-through">{formatPrice(compareAt)}</span> : null}
            </p>

            <div data-line className="mt-7 flex items-center justify-center gap-3 md:justify-start">
              <button type="button" onClick={onAdd} disabled={soldOut || added === product.id} className="kx-btn-citron min-h-12 min-w-[11rem] rounded-full active:scale-[0.97] disabled:opacity-80">
                {soldOut ? 'Sold out' : added === product.id ? (<><Check size={15} /> Added</>) : (<><Plus size={15} /> Add to bag</>)}
              </button>
              <button type="button" onClick={onWishlist} disabled={toggling} aria-pressed={wished} aria-label={`${wished ? 'Remove from' : 'Add to'} wishlist: ${product.name}`} className={ROUND}>
                <Heart size={17} fill={wished ? 'currentColor' : 'none'} />
              </button>
            </div>
            <div data-line className="mt-5">
              <Link to={`/product/${product.slug}`} className="kx-arrow-link inline-flex min-h-11 items-center !text-ivory">
                View details <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>

        {products.length > 1 && (
          <div className="mt-8 flex items-center gap-3">
            <button type="button" onClick={() => go(-1)} aria-label="Previous best seller" className={ROUND}><ArrowLeft size={17} /></button>
            <ul ref={rail} className="kx-rail relative flex min-w-0 flex-1 gap-3 overflow-x-auto py-1">
              {products.map((p, i) => (
                <li key={p.id} className="shrink-0 first:ml-auto last:mr-auto">
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-current={i === current ? 'true' : undefined}
                    aria-label={p.name}
                    className={`block h-[76px] w-[56px] overflow-hidden rounded-b-md rounded-t-full border-2 transition-[border-color,opacity,transform] duration-200 active:scale-95 ${i === current ? 'border-ivory opacity-100' : 'border-transparent opacity-50 hover:opacity-90'}`}
                  >
                    {p.image_url ? (
                      <img src={p.image_url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    ) : (
                      <span className="grid h-full w-full place-items-center bg-charcoal-2 font-brand text-xl text-ivory/50">K</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => go(1)} aria-label="Next best seller" className={ROUND}><ArrowRight size={17} /></button>
          </div>
        )}
      </div>
    </section>
  );
}
