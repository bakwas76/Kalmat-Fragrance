import EmptyGraphic from '@/components/EmptyGraphic';
import { useEffect, useState, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { gsap, useMotion } from '@/lib/motion';
import { Heart, ShoppingBag, Minus, Plus, Truck, ShieldCheck, RefreshCw, Share2, Star, ChevronRight, MessageSquare, Image as ImageIcon, Camera, X,} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product, Category, Collection, Review, ProductVariant } from '@/types';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatPrice, discountPercent } from '@/lib/format';
import ProductTile from '@/components/ProductTile';
import RatingMeter from '@/components/RatingMeter';
import SectionTitle from '@/components/SectionTitle';
import Seo from '@/components/Seo';

interface ReviewFormState { rating: number; title: string; comment: string; author_name: string; }

export default function ProductDetails() {
  const { slug } = useParams();
  const { toast } = useToast();
  const { addItem } = useCart();
  const { isWishlisted, toggle } = useWishlist();
  const { user } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [productImages, setProductImages] = useState<string[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [collection, setCollection] = useState<Collection | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewers, setReviewers] = useState<
  Record<string, { full_name: string; avatar_url: string | null }>
>({});
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'notes' | 'ingredients' | 'reviews'>('notes');
  const [zoomed, setZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [direction, setDirection] = useState(1);
  const [viewerCount, setViewerCount] = useState(1);

  useEffect(() => {
  const randomCount = () => {
    const roll = Math.random();

    if (roll < 0.6) {
      return Math.floor(Math.random() * 3) + 1; // 1–3
    }

    if (roll < 0.9) {
      return Math.floor(Math.random() * 5) + 4; // 4–8
    }

    return Math.floor(Math.random() * 12) + 9; // 9–20
  };

  setViewerCount(randomCount());

  const interval = setInterval(() => {
    setViewerCount(randomCount());
  }, 10000);

  return () => clearInterval(interval);
}, []);

  useEffect(() => {
  if (!product) return;

  const loadViewerCount = async () => {
    const cutoff = new Date(Date.now() - 2 * 60 * 1000).toISOString();

    const { count, error } = await supabase
      .from('product_viewers')
      .select('*', { count: 'exact', head: true })
      .eq('product_id', product.id)
      .gte('last_seen', cutoff);

    if (!error) {
      setViewerCount(count || 1);
    }
  };

  loadViewerCount();

  const interval = setInterval(loadViewerCount, 30000);

  return () => clearInterval(interval);
}, [product]);

const sessionIdRef = useRef(
  sessionStorage.getItem('viewer_session_id') || crypto.randomUUID()
);

useEffect(() => {
  sessionStorage.setItem('viewer_session_id', sessionIdRef.current);
}, []);

  const [reviewForm, setReviewForm] = useState<ReviewFormState>({ rating: 5, title: '', comment: '', author_name: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [userExistingReview, setUserExistingReview] = useState<Review | null>(null);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [reviewImages, setReviewImages] = useState<File[]>([]);
  const [reviewImagePreviews, setReviewImagePreviews] = useState<string[]>([]);
  const [uploadingReviewImages, setUploadingReviewImages] = useState(false);

  useEffect(() => {
    setLoading(true);
    (async () => {
      const { data: prod } = await supabase.from('products').select('*').eq('slug', slug).eq('is_visible', true).maybeSingle();
      if (!prod) { setLoading(false); return; }
      const p = prod as Product;
      setProduct(p);

      // const [cat, col, revs, rel, varRes] = await Promise.all([
      const [cat, col, revs, rel, varRes, profiles, imagesRes] = await Promise.all([
        p.category_id ? supabase.from('categories').select('*').eq('id', p.category_id).maybeSingle() : Promise.resolve({ data: null }),
        p.collection_id ? supabase.from('collections').select('*').eq('id', p.collection_id).maybeSingle() : Promise.resolve({ data: null }),
        supabase.from('product_reviews').select('*').eq('product_id', p.id).eq('status', 'approved').order('created_at', { ascending: false }),
        supabase.from('products').select('*').neq('id', p.id).eq('is_visible', true).limit(4),
        supabase.from('product_variants').select('*').eq('product_id', p.id).order('sort_order', { ascending: true }),
        supabase.from('profiles').select('id, full_name, avatar_url'),
        supabase.from('product_images').select('*').eq('product_id', p.id).order('sort_order', { ascending: true }),
      ]);
      const imageList = (imagesRes.data || []) as {
  image_url: string;
  sort_order: number;
}[];

setProductImages(imageList.map((img) => img.image_url));
      const vList = (varRes.data as ProductVariant[]) || [];
      setVariants(vList);
      const def = vList.find((v) => v.is_default) || vList[0];
      setSelectedVariantId(def?.id ?? null);
      setCategory((cat.data as Category) || null);
      setCollection((col.data as Collection) || null);
      setReviews((revs.data as Review[]) || []);
      
      const profileMap: Record<
  string,
  { full_name: string; avatar_url: string | null }
> = {};

(
  (profiles.data as {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
  }[]) || []
).forEach((profile) => {
  profileMap[profile.id] = {
    full_name: profile.full_name || 'Customer',
    avatar_url: profile.avatar_url || null,
  };
});

setReviewers(profileMap);
      
      let relProducts = (rel.data as Product[]) || [];
      if (p.category_id) {
        const { data: catRel } = await supabase.from('products').select('*').eq('category_id', p.category_id).neq('id', p.id).eq('is_visible', true).limit(4);
        if (catRel && catRel.length > 0) relProducts = catRel as Product[];
      }
      setRelated(relProducts);
      setLoading(false);
    })();
  }, [slug]);

  useEffect(() => {
    if (!product || !user) return;
    (async () => {
      const [revRes, ordersRes] = await Promise.all([
        supabase.from('product_reviews').select('*').eq('product_id', product.id).eq('user_id', user.id).maybeSingle(),
        supabase.from('orders').select('id, items, order_status').eq('user_id', user.id).in('order_status', ['confirmed', 'processing', 'shipped', 'delivered']),
      ]);
      setUserExistingReview((revRes.data as Review) || null);
      const orders = (ordersRes.data as { id: string; items: { product_id?: string; id?: string }[]; order_status: string }[]) || [];
      setHasPurchased(orders.some((o) => o.items.some((it) => (it.product_id || it.id) === product.id)));
    })();
  }, [product, user]);

  useEffect(() => {
  if (!product) return;

  const sessionId =
    sessionStorage.getItem('product-viewer-session') ||
    crypto.randomUUID();

  sessionStorage.setItem('product-viewer-session', sessionId);
  sessionIdRef.current = sessionId;

  supabase.from('product_viewers').upsert(
    {
      product_id: product.id,
      session_id: sessionId,
      last_seen: new Date().toISOString(),
    },
    {
      onConflict: 'product_id,session_id',
    }
  );
}, [product]);



  const reduceMotion = useReducedMotion();
  const mainRef = useRef<HTMLElement>(null);
  useMotion(mainRef, () => {
    gsap.from('[data-gallery]', { clipPath: 'inset(100% 0 0 0)', duration: 1.1, ease: 'power4.inOut' });
    gsap.from('[data-info] > *', { autoAlpha: 0, x: 28, duration: 0.7, stagger: 0.06, delay: 0.25, ease: 'power3.out' });
  }, [product?.id, loading]);

  if (loading) {
    return (
      <div data-loading role="status" aria-label="Loading fragrance" className="kx-container grid gap-10 py-16 lg:grid-cols-2 lg:gap-16">
        <div className="kx-skeleton kx-arch aspect-[4/5] lg:ml-24" />
        <div className="space-y-5 lg:pt-10">
          <div className="kx-skeleton h-3 w-32" />
          <div className="kx-skeleton h-12 w-4/5" />
          <div className="kx-skeleton h-4 w-40" />
          <div className="kx-skeleton h-24 w-full" />
          <div className="kx-skeleton h-12 w-full" />
        </div>
      </div>
    );
  }
  if (!product) {
    return (
      <div className="kx-container py-32 text-center">
        <p className="font-display text-4xl text-charcoal">Fragrance Not Found</p>
        <Link to="/shop" className="kx-btn-solid mt-8">Browse All Fragrances</Link>
      </div>
    );
  }

  const selectedVariant = variants.find((v) => v.id === selectedVariantId) || null;

const displayPrice = selectedVariant ? selectedVariant.price : product.price;
const displayCompareAt = selectedVariant
  ? selectedVariant.compare_at_price
  : product.compare_at_price;

const displayStock = selectedVariant ? selectedVariant.stock : product.stock;
const displayVolume = selectedVariant ? selectedVariant.volume_ml : product.volume_ml;

const galleryImages = [
  ...(selectedVariant?.image_url ? [selectedVariant.image_url] : []),
  ...(productImages.length > 0
    ? productImages
    : product.image_url
      ? [product.image_url]
      : []),
].filter((url, index, arr) => arr.indexOf(url) === index);

const activeImage =
  galleryImages[selectedImageIndex] || galleryImages[0] || null;

  const handleNext = () => {
  if (variants.length === 0) return;

  const currentIndex = variants.findIndex(
    (v) => v.id === selectedVariantId
  );

  const nextIndex =
    currentIndex < 0 || currentIndex === variants.length - 1
      ? 0
      : currentIndex + 1;

  setDirection(1);
  setSelectedVariantId(variants[nextIndex].id);
    setSelectedImageIndex(0);
};

const handlePrev = () => {
  if (variants.length === 0) return;

  const currentIndex = variants.findIndex(
    (v) => v.id === selectedVariantId
  );

  const prevIndex =
    currentIndex <= 0
      ? variants.length - 1
      : currentIndex - 1;

  setDirection(-1);
  setSelectedVariantId(variants[prevIndex].id);
  setSelectedImageIndex(0);
};

const outOfStock = displayStock <= 0;
const discount = discountPercent(displayPrice, displayCompareAt);
const wished = isWishlisted(product.id);

  
  const onAddToCart = () => {
    addItem(product, qty, selectedVariant);
    const sizeLabel = selectedVariant ? selectedVariant.size_label : `${product.volume_ml}ml`;
    toast(`${qty} × ${product.name} (${sizeLabel}) added to your bag`);
  };

  const onWishlist = async () => {
    await toggle(product);
    toast(wished ? 'Removed from wishlist' : 'Added to wishlist');
  };

  const onShare = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title: product.name, url }); } catch { /* */ } }
    else { navigator.clipboard.writeText(url); toast('Link copied to clipboard'); }
  };

  const onZoomMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setZoomPos({ x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 });
  };

  const refreshReviews = async () => {
    if (!product) return;
    const [revs, prod] = await Promise.all([
      supabase.from('product_reviews').select('*').eq('product_id', product.id).eq('status', 'approved').order('created_at', { ascending: false }),
      supabase.from('products').select('*').eq('id', product.id).maybeSingle(),
    ]);
    setReviews((revs.data as Review[]) || []);
    if (prod.data) setProduct(prod.data as Product);
  };

  const handleReviewImages = (files: FileList | null) => {
  if (!files) return;

  const selectedFiles = Array.from(files).filter((file) =>
    file.type.startsWith('image/')
  );

  const remaining = 5 - reviewImages.length;
  const filesToAdd = selectedFiles.slice(0, remaining);

  if (filesToAdd.length === 0) return;

  setReviewImages((prev) => [...prev, ...filesToAdd]);

  setReviewImagePreviews((prev) => [
    ...prev,
    ...filesToAdd.map((file) => URL.createObjectURL(file)),
  ]);
};

const removeReviewImage = (index: number) => {
  setReviewImages((prev) => prev.filter((_, i) => i !== index));

  setReviewImagePreviews((prev) => {
    const updated = [...prev];

    if (updated[index]) {
      URL.revokeObjectURL(updated[index]);
    }

    updated.splice(index, 1);
    return updated;
  });
};

const submitReview = async () => {
  if (!user || !product) return;

  if (!reviewForm.comment.trim()) {
    toast('Please write a review', 'error');
    return;
  }

  setSubmittingReview(true);
  setUploadingReviewImages(true);

  try {
    let uploadedImageUrls: string[] = [];

    // =========================
    // 1. Upload review images
    // =========================
    if (reviewImages.length > 0) {
      for (const file of reviewImages) {
        const fileExt = file.name.split('.').pop() || 'jpg';

        const filePath = `${user.id}/${product.id}/${crypto.randomUUID()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('review-images')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
            contentType: file.type,
          });

        if (uploadError) {
          console.error('REVIEW IMAGE UPLOAD ERROR:', uploadError);
          toast(`Image upload failed: ${uploadError.message}`, 'error');
          return;
        }

        const { data: publicUrlData } = supabase.storage
          .from('review-images')
          .getPublicUrl(filePath);

        if (publicUrlData?.publicUrl) {
          uploadedImageUrls.push(publicUrlData.publicUrl);
        }
      }
    }

    setUploadingReviewImages(false);

    // =========================
    // 2. EDIT EXISTING REVIEW
    // =========================
    if (editingReview) {
      const { error } = await supabase
        .from('product_reviews')
        .update({
          rating: reviewForm.rating,
          title: reviewForm.title || null,
          comment: reviewForm.comment,
          author_name:
          reviewForm.author_name || user.user_metadata?.username || user.user_metadata?.name || 'Anonymous',
          verified_purchase: hasPurchased,
          image_urls: uploadedImageUrls,
          status: 'pending',
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingReview.id)
        .eq('user_id', user.id);

      if (error) {
        console.error('REVIEW UPDATE ERROR:', error);
        toast(error.message, 'error');
        return;
      }

      toast('Review updated — pending approval');

      setEditingReview(null);
    }

    // =========================
    // 3. CREATE NEW REVIEW
    // =========================
    else {
      const { error } = await supabase
        .from('product_reviews')
        .insert({
          product_id: product.id,
          user_id: user.id,
          author_name:
          reviewForm.author_name || user.user_metadata?.username || user.user_metadata?.name || 'Anonymous',
          email: user.email || null,
          rating: reviewForm.rating,
          title: reviewForm.title || null,
          comment: reviewForm.comment,
          verified_purchase: hasPurchased,
          status: 'pending',
          image_urls: uploadedImageUrls,
        });

      if (error) {
        console.error('REVIEW INSERT ERROR:', error);

        if (error.code === '23505') {
          toast(
            'You have already reviewed this fragrance',
            'error'
          );
        } else {
          toast(error.message, 'error');
        }

        return;
      }

      toast('Review submitted — pending approval');
    }

    // =========================
    // 4. Get user's review
    // =========================
    const { data: myRev, error: myRevError } = await supabase
      .from('product_reviews')
      .select('*')
      .eq('product_id', product.id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (myRevError) {
      console.error('FETCH REVIEW ERROR:', myRevError);
    }

    setUserExistingReview((myRev as Review) || null);

    // =========================
    // 5. Reset form
    // =========================
    setReviewForm({
      rating: 5,
      title: '',
      comment: '',
      author_name: '',
    });

    // Clear image previews
    reviewImagePreviews.forEach((url) => {
      URL.revokeObjectURL(url);
    });

    setReviewImages([]);
    setReviewImagePreviews([]);

    // =========================
    // 6. Refresh approved reviews
    // =========================
    await refreshReviews();

  } catch (err) {
    console.error('REVIEW ERROR:', err);

    toast(
      err instanceof Error
        ? err.message
        : 'Could not submit review',
      'error'
    );
  } finally {
    setUploadingReviewImages(false);
    setSubmittingReview(false);
  }
};

  return (
    <>
      <Seo title={product.name} description={product.description} image={product.image_url || undefined} />

      {/* Breadcrumb */}
      <div className="kx-container pt-5">
        <div className="flex items-center gap-2 text-[10px] uppercase text-ink-mute" style={{ letterSpacing: '0.2em' }}>
          <Link to="/" className="hover:text-gold-deep">Home</Link><ChevronRight size={12} />
          <Link to="/shop" className="hover:text-gold-deep">Shop</Link><ChevronRight size={12} />
          {category && <><Link to={`/shop?category=${category.slug}`} className="hover:text-gold-deep">{category.name}</Link><ChevronRight size={12} /></>}
          <span className="text-charcoal">{product.name}</span>
        </div>
      </div>

      {/* Main split */}
      <section ref={mainRef} className="kx-container py-10 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Gallery */}
          <div className="relative mx-auto w-full max-w-[64svh] pl-0 lg:max-w-none lg:pl-24">

            <div
              data-gallery
              className="kx-img-frame kx-arch relative aspect-[4/5] cursor-grab overflow-hidden bg-ivory-2"
              onMouseEnter={() => setZoomed(true)}
              onMouseLeave={() => setZoomed(false)}
              onMouseMove={onZoomMove}
            >


  {activeImage ? (
  <AnimatePresence initial={false} custom={direction} mode="wait">
   <motion.img
  key={activeImage}
  src={activeImage}
  alt={product.name}
  initial={reduceMotion ? false : { opacity: 0, x: direction * 48 }}
  animate={{ opacity: 1, x: 0, scale: zoomed ? 2 : 1 }}
  exit={reduceMotion ? undefined : { opacity: 0, x: direction * -48 }}
  transition={{ duration: 0.28, scale: { duration: 0.3 } }}
  drag="x"
  dragConstraints={{ left: 0, right: 0 }}
  dragElastic={0.8}
  onDragEnd={(_, info) => {
    const swipeThreshold = 60;

    if (info.offset.x < -swipeThreshold) {
      handleNext();
    } else if (info.offset.x > swipeThreshold) {
      handlePrev();
    }
  }}
  className="absolute inset-0 h-full w-full cursor-grab object-cover active:cursor-grabbing"
  style={{
    transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
  }}
/>
  </AnimatePresence>
) : (
  
  <div
    className="grid h-full w-full place-items-center"
    style={{ background: 'var(--grad-wine)' }}
  >
    <span className="font-display text-8xl italic text-gold/20">
      {product.brand?.charAt(0) || "K"}
    </span>
  </div>
)}
              {discount > 0 && <span className="kx-badge-sale absolute bottom-4 left-4">−{discount}%</span>}
            </div>
            {galleryImages.length > 1 && (
  <div className="mt-4 flex gap-3 overflow-x-auto lg:absolute lg:left-0 lg:top-0 lg:mt-0 lg:w-20 lg:flex-col lg:overflow-visible">
    {galleryImages.map((image, index) => (
      <button
        key={`${image}-${index}`}
        type="button"
        onClick={() => setSelectedImageIndex(index)}
        className={`h-20 w-16 shrink-0 overflow-hidden border transition-all ${
          selectedImageIndex === index
            ? 'border-gold'
            : 'border-line opacity-60 hover:border-gold/50 hover:opacity-100'
        }`}
      >
        <img
          src={image}
          alt={`${product.name} ${index + 1}`}
          className="h-full w-full object-cover"
        />
      </button>
    ))}
  </div>
)}
            {product.image_url && (
              <p className="mt-4 text-center text-[10px] uppercase text-ink-mute" style={{ letterSpacing: '0.3em' }}>Hover to zoom</p>
            )}
          </div>

          {/* Info — sticky */}
          <div data-info className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-[10px] uppercase text-gold-deep" style={{ letterSpacing: '0.32em' }}>{product.brand}</p>
            <h1 className="mt-3 font-brand text-4xl font-light leading-tight text-charcoal sm:text-5xl">{product.name}</h1>
            <div className="mt-5 flex items-center gap-4">
              <RatingMeter rating={product.rating} count={product.reviews_count} size={16} />
              <button onClick={() => setActiveTab('reviews')} className="text-xs text-ink-mute underline-offset-4 hover:text-gold-deep hover:underline">
                {product.reviews_count} review{product.reviews_count !== 1 ? 's' : ''}
              </button>
            </div>
            <div className="kx-gold-line mt-6" />
            <p className="mt-6 text-base font-light leading-relaxed text-ink-soft">{product.description}</p>
            <p className="mt-3 text-xs text-ink-mute">
            {viewerCount} {viewerCount === 1 ? 'person is' : 'people are'} viewing this product right now
            </p>

            <div className="mt-8 flex items-baseline gap-4">
              <span className="font-display text-3xl text-charcoal">{formatPrice(displayPrice)}</span>
              {displayCompareAt && displayCompareAt > displayPrice && (
                <span className="text-lg text-ink-mute line-through">{formatPrice(displayCompareAt)}</span>
              )}
              <span className="text-sm text-ink-mute">{displayVolume}ml</span>
            </div>

            {/* Variant selector */}
            {variants.length > 0 && (
              <div className="mt-7">
                <p className="kx-field-label">Choose Size</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {variants.map((v) => {
                    const selected = v.id === selectedVariantId;
                    const vOOS = v.stock <= 0;
                    return (
                      <button
                        key={v.id}
                        onClick={() => { setSelectedVariantId(v.id); setQty(1); }}
                        disabled={vOOS}
                        className={`relative min-w-[72px] border px-5 py-3 text-sm transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-40 ${
                          selected
                            ? 'border-gold bg-gold/5 text-charcoal'
                            : 'border-line text-ink-soft hover:border-gold/50'
                        }`}
                      >
                        {v.size_label}
                        {v.is_default && !selected && <span className="absolute -top-px -right-px h-1.5 w-1.5 rounded-full bg-gold" />}
                        {vOOS && <span className="block text-[9px] uppercase text-ink-mute">Sold out</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stock indicator */}
            {!outOfStock && displayStock <= 10 && (
              <p className="mt-4 text-xs text-gold-deep">Only {displayStock} left in stock</p>
            )}

            {/* Quantity + Add */}
            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-stretch">
              <div className="flex items-center border border-line">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={outOfStock} aria-label="Decrease quantity" className="grid h-12 w-12 place-items-center text-charcoal transition-colors hover:text-gold-deep disabled:opacity-30"><Minus size={15} /></button>
                <span className="w-12 text-center font-display text-lg">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(displayStock, q + 1))} disabled={outOfStock || qty >= displayStock} aria-label="Increase quantity" className="grid h-12 w-12 place-items-center text-charcoal transition-colors hover:text-gold-deep disabled:opacity-30"><Plus size={15} /></button>
              </div>
              <button onClick={onAddToCart} disabled={outOfStock} className="kx-btn-solid flex-1">
                {outOfStock ? 'Sold Out' : <><ShoppingBag size={15} /> Add to Bag</>}
              </button>
              <button onClick={onWishlist} className="grid h-12 w-12 place-items-center border border-line transition-all hover:border-gold" aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={wished}>
                <Heart size={18} fill={wished ? 'currentColor' : 'none'} stroke="currentColor" className={wished ? 'text-gold-deep' : 'text-charcoal'} />
              </button>
            </div>

            {/* Assurances */}
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-line-soft pt-7">
              {[{ Icon: Truck, t: 'Free over Rs 5,000' }, { Icon: ShieldCheck, t: '100% Authentic' }, { Icon: RefreshCw, t: 'Easy Returns' }].map((a) => (
                <div key={a.t} className="flex flex-col items-center gap-2 text-center">
                  <a.Icon size={18} className="text-gold" strokeWidth={1.3} />
                  <p className="text-[10px] font-light text-ink-soft">{a.t}</p>
                </div>
              ))}
            </div>

            {/* Share */}
            <button onClick={onShare} className="mt-7 inline-flex items-center gap-2 text-[10px] uppercase text-ink-mute transition-colors hover:text-gold-deep" style={{ letterSpacing: '0.24em' }}>
              <Share2 size={13} /> Share
            </button>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <section className="border-t border-line bg-ivory-2">
        <div className="kx-container py-12 lg:py-16">
          <div className="flex gap-6 overflow-x-auto border-b border-line sm:gap-8" role="tablist">
            {[
              { k: 'notes', l: 'Fragrance Notes' },
              { k: 'ingredients', l: 'Ingredients' },
              { k: 'reviews', l: `Reviews (${reviews.length})` },
            ].map((t) => (
              <button key={t.k} type="button" role="tab" aria-selected={activeTab === t.k} onClick={() => setActiveTab(t.k as typeof activeTab)} className={`relative shrink-0 pb-4 text-[11px] uppercase transition-colors ${activeTab === t.k ? 'text-charcoal' : 'text-ink-mute hover:text-charcoal'}`} style={{ letterSpacing: '0.24em' }}>
                {t.l}
                {activeTab === t.k && <motion.span layoutId={reduceMotion ? undefined : 'pd-tab'} className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold-deep" />}
              </button>
            ))}
          </div>

          <div className="mt-10">
            {activeTab === 'notes' && (
              <div className="flex flex-col items-center gap-3">
                {[
                  { title: 'Top Notes', notes: product.top_notes, width: 'max-w-md', tone: 'bg-bg-card border border-line rounded-t-[999px] pt-12', text: 'text-charcoal' },
                  { title: 'Heart Notes', notes: product.middle_notes, width: 'max-w-2xl', tone: 'bg-ivory-3', text: 'text-charcoal' },
                  { title: 'Base Notes', notes: product.base_notes, width: 'max-w-4xl', tone: 'kx-wine', text: 'kx-citron-text' },
                ].map((n, i) => (
                  <motion.div key={n.title} initial={reduceMotion ? false : { opacity: 0, scaleX: 0.7 }} animate={{ opacity: 1, scaleX: 1 }} transition={{ duration: 0.6, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }} className={`w-full px-6 py-7 text-center ${n.width} ${n.tone}`}>
                    <h3 className={`font-display text-2xl ${n.text}`}>{n.title}</h3>
                    {n.notes.length > 0 ? (
                      <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1">
                        {n.notes.map((note) => <li key={note} className={`text-sm font-light ${n.text}`}>{note}</li>)}
                      </ul>
                    ) : <p className={`mt-3 text-sm ${n.text}`}>Not specified</p>}
                  </motion.div>
                ))}
              </div>
            )}

            {activeTab === 'ingredients' && (
              <div className="max-w-2xl">
                <p className="text-base font-light leading-relaxed text-ink-soft">{product.ingredients || 'Full ingredients list available upon request.'}</p>
                <div className="mt-8 grid grid-cols-2 gap-6 border-t border-line-soft pt-8 sm:grid-cols-4">
                  {[{ l: 'Volume', v: `${product.volume_ml}ml` }, { l: 'Gender', v: product.gender }, { l: 'SKU', v: product.sku || '—' }, { l: 'Collection', v: collection?.name || '—' }].map((d) => (
                    <div key={d.l}><p className="kx-label">{d.l}</p><p className="mt-1 text-sm text-charcoal">{d.v}</p></div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="grid gap-10 lg:grid-cols-3">
                {/* Reviews list */}
                <div className="lg:col-span-2">
                  {reviews.length === 0 ? (
                    <div className="py-12 text-center">
                      <EmptyGraphic icon={MessageSquare} className="mx-auto" />
                      <p className="mt-6 text-sm text-ink-mute">No reviews yet. Be the first to share your experience.</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {reviews.map((rev) => (
                        <div key={rev.id} className="border border-line bg-bg-card p-7">
                          <div className="flex items-center justify-between">
                            <RatingMeter rating={rev.rating} size={14} showCount={false} />
                            {rev.verified_purchase && <span className="text-[10px] uppercase text-gold-deep" style={{ letterSpacing: '0.2em' }}>Verified</span>}
                          </div>
                          {rev.title && <h4 className="mt-3 font-display text-xl text-charcoal">{rev.title}</h4>}
                          <p className="mt-2 text-sm font-light leading-relaxed text-ink-soft">{rev.comment}</p>
                          {rev.image_urls && rev.image_urls.length > 0 && (
  <div className="mt-5 flex flex-wrap gap-2">
    {rev.image_urls.map((url, index) => (
      <a
        key={`${url}-${index}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="h-20 w-20 overflow-hidden border border-line bg-ivory-2 sm:h-24 sm:w-24"
      >
        <img
          src={url}
          alt={`Review photo ${index + 1}`}
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
        />
      </a>
    ))}
  </div>
)}
                          <div className="mt-5 flex items-center gap-3 border-t border-line-soft pt-4">
                            <div className="h-9 w-9 overflow-hidden rounded-full border border-gold/25 bg-gold/5">
  {rev.user_id && reviewers[rev.user_id]?.avatar_url ? (
    <img
      src={reviewers[rev.user_id].avatar_url}
      alt={reviewers[rev.user_id].full_name || 'Customer'}
      className="h-full w-full object-cover"
    />
  ) : (
    <div className="grid h-full w-full place-items-center font-display italic text-gold">
      {(rev.user_id && reviewers[rev.user_id]?.full_name
        ? reviewers[rev.user_id].full_name
        : rev.author_name || 'C'
      ).charAt(0).toUpperCase()}
    </div>
  )}
</div>
                            <div>
                              <p className="text-sm font-medium text-charcoal">
                                {rev.user_id && reviewers[rev.user_id]
                                 ? reviewers[rev.user_id].full_name
                                 : rev.author_name?.includes('@')
                                 ? 'Customer'
                                 : rev.author_name}
                              </p>
                              <p className="text-[11px] text-ink-mute">{new Date(rev.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                            </div>
                          </div>
                          {rev.admin_reply && (
                            <div className="mt-4 ml-12 border-l-2 border-gold/30 bg-gold/5 px-4 py-3">
                              <p className="text-[10px] uppercase text-gold-deep" style={{ letterSpacing: '0.2em' }}>Kalmat responds</p>
                              <p className="mt-1 text-sm font-light text-ink-soft">{rev.admin_reply}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Review form / status */}
                <div>
                  {!user ? (
                    <div className="border border-line bg-bg-card p-8 text-center">
                      <MessageSquare size={24} className="mx-auto text-gold/40" />
                      <p className="mt-4 font-display text-xl text-charcoal">Share Your Experience</p>
                      <p className="mt-3 text-sm text-ink-mute">Sign in to leave a review</p>
                      <Link to="/login" className="kx-btn-solid mt-6 w-full">Sign In</Link>
                    </div>
                  ) : userExistingReview && !editingReview ? (
                    <div className="border border-line bg-bg-card p-8">
                      <p className="font-display text-xl text-charcoal">Your Review</p>
                      <div className="mt-4"><RatingMeter rating={userExistingReview.rating} size={14} showCount={false} /></div>
                      <p className="mt-3 text-sm font-light text-ink-soft">{userExistingReview.comment}</p>
                      <span className="mt-4 inline-block text-[10px] uppercase text-gold-deep" style={{ letterSpacing: '0.2em' }}>Status: {userExistingReview.status}</span>
                      <button onClick={() => { setEditingReview(userExistingReview); setReviewForm({ rating: userExistingReview.rating, title: userExistingReview.title || '', comment: userExistingReview.comment, author_name: userExistingReview.author_name }); }} className="kx-btn-ghost mt-6 w-full">Edit Review</button>
                    </div>
                  ) : hasPurchased || editingReview ? (
                    <div className="border border-line bg-bg-card p-8">
                      <p className="font-display text-xl text-charcoal">{editingReview ? 'Edit Review' : 'Write a Review'}</p>
                      <div className="mt-5">
                        <p className="kx-label mb-2">Rating</p>
                        <div className="flex gap-1.5">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} type="button" aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={n === reviewForm.rating} onClick={() => setReviewForm((f) => ({ ...f, rating: n }))}>
                              <Star size={22} fill={n <= reviewForm.rating ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1} className={`text-gold-deep ${n <= reviewForm.rating ? '' : 'opacity-30'}`} />
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="mt-5">
                        <p className="kx-field-label">Title (optional)</p>
                        <input value={reviewForm.title} onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))} className="kx-input" placeholder="Summarize your experience" />
                      </div>
                      <div className="mt-5">
                        <p className="kx-field-label">Your Review</p>
                        <textarea rows={4} value={reviewForm.comment} onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))} className="kx-textarea" placeholder="Describe the scent, longevity, and your impression" />
                      </div>

                      <div className="mt-6">
  <div className="flex items-center justify-between">
    <div>
      <p className="kx-field-label">Add Photos</p>
      <p className="mt-1 text-[11px] text-ink-mute">
        Show others what your experience looks like
      </p>
    </div>

    <span className="text-[10px] uppercase tracking-[0.18em] text-ink-mute">
      {reviewImages.length}/5
    </span>
  </div>

  <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
    {/* Upload photos */}
    {reviewImages.length < 5 && (
      <>
        <label className="group flex aspect-square cursor-pointer flex-col items-center justify-center border border-dashed border-line bg-ivory-2 transition-all hover:border-gold hover:bg-gold/5">
          <ImageIcon
            size={21}
            strokeWidth={1.4}
            className="text-ink-mute transition-colors group-hover:text-gold"
          />

          <span className="mt-2 text-[9px] uppercase tracking-[0.15em] text-ink-mute group-hover:text-gold-deep">
            Gallery
          </span>

          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleReviewImages(e.target.files);
              e.currentTarget.value = '';
            }}
          />
        </label>

        {/* Camera */}
        <label className="group flex aspect-square cursor-pointer flex-col items-center justify-center border border-dashed border-line bg-ivory-2 transition-all hover:border-gold hover:bg-gold/5">
          <Camera
            size={21}
            strokeWidth={1.4}
            className="text-ink-mute transition-colors group-hover:text-gold"
          />

          <span className="mt-2 text-[9px] uppercase tracking-[0.15em] text-ink-mute group-hover:text-gold-deep">
            Camera
          </span>

          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              handleReviewImages(e.target.files);
              e.currentTarget.value = '';
            }}
          />
        </label>
      </>
    )}

    {/* Preview images */}
    {reviewImagePreviews.map((src, index) => (
      <div
        key={src}
        className="group relative aspect-square overflow-hidden border border-line bg-ivory-2"
      >
        <img
          src={src}
          alt={`Review photo ${index + 1}`}
          className="h-full w-full object-cover"
        />

        <button
          type="button"
          onClick={() => removeReviewImage(index)}
          className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/75 text-white opacity-0 transition-opacity group-hover:opacity-100"
          aria-label="Remove photo"
        >
          <X size={13} />
        </button>

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-5">
          <span className="text-[9px] text-white">
            Photo {index + 1}
          </span>
        </div>
      </div>
    ))}
  </div>

  <p className="mt-3 text-[10px] text-ink-mute">
    Up to 5 photos · JPG, PNG or HEIC
  </p>
</div>
                      
                      <button onClick={submitReview} disabled={submittingReview} className="kx-btn-solid mt-6 w-full">
                        {submittingReview ? 'Submitting...' : editingReview ? 'Update Review' : 'Submit Review'}
                      </button>
                      {editingReview && <button onClick={() => setEditingReview(null)} className="kx-btn-ghost mt-3 w-full">Cancel</button>}
                    </div>
                  ) : (
                    <div className="border border-line bg-bg-card p-8 text-center">
                      <MessageSquare size={24} className="mx-auto text-gold/40" />
                      <p className="mt-4 font-display text-xl text-charcoal">Only verified buyers can review</p>
                      <p className="mt-3 text-sm text-ink-mute">Purchase this fragrance to share your thoughts.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="kx-section">
          <div className="kx-container">
            <SectionTitle eyebrow="You May Also Love" title="Related Fragrances" />
            <div className="mt-14 grid grid-cols-2 gap-5 sm:gap-6 lg:grid-cols-4 lg:gap-7">
              {related.map((p, i) => <ProductTile key={p.id} product={p} index={i} />)}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
