import { useEffect, useState } from 'react';
import HeroSection from '@/components/HeroSection';
import FaqSection from '@/components/FaqSection';
import TrustStrip from '@/components/home/TrustStrip';
import FeaturedSection from '@/components/home/FeaturedSection';
import BestSellers from '@/components/home/BestSellers';
import NewArrivals from '@/components/home/NewArrivals';
import Categories from '@/components/home/Categories';
import CollectionsShowcase from '@/components/home/CollectionsShowcase';
import BrandStory from '@/components/home/BrandStory';
import ScentNotes from '@/components/home/ScentNotes';
import Reviews from '@/components/home/Reviews';
import SocialWorld from '@/components/home/SocialWorld';
import OrderingInfo from '@/components/home/OrderingInfo';
import { supabase } from '@/lib/supabase';
import { BRAND } from '@/lib/constants';
import type { Product, Category, Collection, Review } from '@/types';
import Seo from '@/components/Seo';

export const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: BRAND.name,
  url: 'https://www.kalmatfragrance.store/',
  logo: 'https://www.kalmatfragrance.store/logo_1.png',
  email: BRAND.email,
  telephone: BRAND.phone,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Karachi',
    addressRegion: 'Sindh',
    addressCountry: 'PK',
  },
  sameAs: [BRAND.instagram, BRAND.facebook, BRAND.twitter].filter(
    (url) => url && !url.match(/^https?:\/\/(www\.)?(instagram|facebook|twitter|x)\.com\/?$/),
  ),
};

export const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Kalmat Fragrance — The Art of Luxury Perfumery',
  description:
    'Handcrafted luxury perfumes with rare oud, rose, and amber. Shop authentic fragrance collections online in Pakistan.',
  url: 'https://www.kalmatfragrance.store/',
  isPartOf: {
    '@type': 'WebSite',
    name: BRAND.name,
    url: 'https://www.kalmatfragrance.store/',
  },
  about: {
    '@type': 'Organization',
    name: BRAND.name,
  },
};

export const BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: 'https://www.kalmatfragrance.store/',
    },
  ],
};

export default function Home() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewers, setReviewers] = useState<
  Record<string, { full_name: string; avatar_url: string | null }>
>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [feat, best, fresh, cats, cols, revs] = await Promise.all([
        supabase.from('products').select(`*,variants:product_variants(*)`).eq('featured', true).eq('is_visible', true).limit(4),
        supabase.from('products').select(`*,variants:product_variants(*)`).eq('best_seller', true).eq('is_visible', true).limit(8),
        supabase.from('products').select(`*,variants:product_variants(*)`).eq('is_new', true).eq('is_visible', true).limit(4),
        supabase.from('categories').select('*').limit(6),
        supabase.from('collections').select('*').limit(3),
        supabase.from('product_reviews').select('*').order('created_at', { ascending: false }).limit(3),
      ]);
      setFeatured((feat.data as any) || []);
      setBestSellers((best.data as any) || []);
      setNewArrivals((fresh.data as any) || []);
      setCategories((cats.data as Category[]) || []);
      setCollections((cols.data as Collection[]) || []);
      const reviewList = (revs.data as Review[]) || [];
setReviews(reviewList);

const userIds = reviewList
  .map((rev) => rev.user_id)
  .filter(Boolean);

if (userIds.length > 0) {
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', userIds);

  const map: Record<
  string,
  { full_name: string; avatar_url: string | null }
> = {};

  (profiles || []).forEach((profile) => {
  map[profile.id] = {
    full_name: profile.full_name || '',
    avatar_url: profile.avatar_url || null,
  };
});

  setReviewers(map);
}

setLoading(false);
    })();
  }, []);

  return (
    <div className="w-full max-w-full overflow-x-clip">
      <Seo />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_SCHEMA) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_SCHEMA) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_SCHEMA) }} />
      <HeroSection />
      <TrustStrip />
      {loading ? (
        <div data-loading className="kx-container kx-section grid grid-cols-2 gap-5 lg:grid-cols-4" role="status" aria-label="Loading fragrances">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="kx-skeleton kx-arch aspect-[4/5]" />)}
        </div>
      ) : (
        <>
          <FeaturedSection products={featured} />
          <BestSellers products={bestSellers} />
          <NewArrivals products={newArrivals} />
          <Categories categories={categories} />
          <CollectionsShowcase collections={collections} />
        </>
      )}
      <BrandStory />
      <ScentNotes />
      <Reviews reviews={reviews} reviewers={reviewers} />
      <SocialWorld />
      <OrderingInfo />
      <section className="kx-section">
        <div className="kx-container max-w-4xl">
          <FaqSection />
        </div>
      </section>
    </div>
  );
}
