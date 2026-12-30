import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Plus, Check } from 'lucide-react';
import type { Product } from '@/types';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice, discountPercent } from '@/lib/format';
import RatingMeter from './RatingMeter';

interface ProductTileProps {
  product: Product;
  index?: number;
  /** image frame shape: the crest arch or a straight crop */
  shape?: 'arch' | 'square';
  tone?: 'dark' | 'light';
}

export default function ProductTile({ product, shape = 'square', tone = 'dark' }: ProductTileProps) {
  const { addItem } = useCart();
  const { isWishlisted, toggle } = useWishlist();
  const { toast } = useToast();
  const [added, setAdded] = useState(false);
  const [toggling, setToggling] = useState(false);

  const wished = isWishlisted(product.id);

const outOfStock =
  product.variants && product.variants.length > 0
    ? product.variants.every((variant) => Number(variant.stock) <= 0)
    : Number(product.stock) <= 0;

const discount = discountPercent(product.price, product.compare_at_price);
  const def = product.variants?.find((v) => v.is_default);
  const price = def?.price ?? product.price;
  const compareAt = def?.compare_at_price ?? product.compare_at_price;
  const sizes = product.variants && product.variants.length > 1
    ? [...product.variants].sort((a, b) => a.sort_order - b.sort_order).map((v) => `${v.volume_ml}ml`).join(' / ')
    : `${product.volume_ml}ml`;
  const light = tone === 'light';

  const onAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    addItem(product, 1);
    setAdded(true);
    toast('Added to your bag');
    setTimeout(() => setAdded(false), 1600);
  };

  const onWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setToggling(true);
    await toggle(product);
    setToggling(false);
  };

  return (
    <article data-card className="group relative h-full">
      <div className={`relative aspect-[4/5] overflow-hidden bg-ivory-3 ${shape === 'arch' ? 'kx-arch' : ''}`}>
        <Link to={`/product/${product.slug}`} tabIndex={-1} aria-hidden className="block h-full w-full">
          {product.image_url && <span aria-hidden="true" className="kx-skeleton absolute inset-0" />}
          {product.image_url ? (
            <span data-card-media className="relative block h-full w-full">
              <img
                src={product.image_url}
                alt={product.name}
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 ${product.hover_image_url ? 'group-hover:opacity-0' : ''}`}
              />
              {product.hover_image_url && (
                <img
                  src={product.hover_image_url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full scale-105 object-cover opacity-0 transition-[opacity,transform] duration-700 group-hover:scale-100 group-hover:opacity-100"
                />
              )}
            </span>
          ) : (
            <span className="grid h-full w-full place-items-center font-display text-6xl text-gold/30">
              {product.brand?.charAt(0) || 'K'}
            </span>
          )}
        </Link>

        <div className={`pointer-events-none absolute left-3 flex flex-col items-start gap-1.5 ${shape === 'arch' ? 'bottom-16' : 'top-3'}`}>
          {product.is_new && !outOfStock && <span className="kx-badge-new">New</span>}
          {discount > 0 && !outOfStock && <span className="kx-badge-sale">−{discount}%</span>}
          {product.best_seller && !outOfStock && !product.is_new && <span className="kx-badge-best">Bestseller</span>}
          {outOfStock && <span className="kx-badge-out">Sold out</span>}
        </div>

        <button
          onClick={onWishlist}
          disabled={toggling}
          aria-label={`${wished ? 'Remove from' : 'Add to'} wishlist: ${product.name}`}
          aria-pressed={wished}
          className={`absolute right-2.5 grid h-10 w-10 place-items-center rounded-full bg-bg-card/90 text-gold shadow-md transition-transform duration-300 hover:scale-110 active:scale-90 disabled:opacity-40 ${shape === 'arch' ? 'bottom-16' : 'top-2.5'}`}
        >
          <Heart size={16} fill={wished ? 'currentColor' : 'none'} strokeWidth={1.6} />
        </button>

        <div className="kx-reveal-action absolute inset-x-0 bottom-0 translate-y-full opacity-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            onClick={onAdd}
            disabled={outOfStock || added}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 bg-charcoal text-[10px] font-medium uppercase tracking-[0.2em] text-ivory transition-colors hover:bg-gold disabled:cursor-not-allowed disabled:opacity-80"
          >
            {outOfStock ? 'Sold out' : added ? (<><Check size={15} /> Added</>) : (<><Plus size={15} /> Add to bag</>)}
          </button>
        </div>
      </div>

      <Link to={`/product/${product.slug}`} className="mt-4 block">
        <h3 className={`font-brand text-2xl leading-tight transition-colors duration-300 ${light ? 'text-ivory' : 'text-charcoal group-hover:text-gold'}`}>
          {product.name}
        </h3>
        <p className={`mt-1 text-xs capitalize ${light ? 'text-ivory/70' : 'text-ink-mute'}`}>{sizes} · {product.gender}</p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
          <span className={`text-base font-medium ${light ? 'text-ivory' : 'text-gold'}`}>{formatPrice(price)}</span>
          {compareAt && compareAt > price ? (
            <span className={`text-sm line-through ${light ? 'text-ivory/55' : 'text-ink-mute'}`}>{formatPrice(compareAt)}</span>
          ) : null}
        </div>
        {product.reviews_count > 0 && (
          <div className="mt-2">
            <RatingMeter rating={product.rating} count={product.reviews_count} size={12} tone={tone === 'light' ? 'light' : 'dark'} />
          </div>
        )}
      </Link>
    </article>
  );
}
