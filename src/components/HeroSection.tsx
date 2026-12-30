import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { HeroBanner } from '@/types';
import { gsap, SplitText, useMotion } from '@/lib/motion';
import { isCovered, onReveal } from '@/lib/splash';

/** Columns present on the live hero_banner row but not in the shared type. */
type HeroRow = HeroBanner & {
  title?: string | null;
  button_text?: string | null;
  button_link?: string | null;
  image_url?: string | null;
};

export default function HeroSection() {
  const [banner, setBanner] = useState<HeroRow | null>(null);
  const [loading, setLoading] = useState(true);
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const loadBanner = async () => {
      const { data } = await supabase
        .from('hero_banner')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      setBanner((data as HeroRow) || null);
      setLoading(false);
    };

    loadBanner();
  }, []);

  // Cinematic layered reveal: curtain opens, image settles, headline rises line by line.
  useMotion(
    root,
    () => {
      if (loading) return;
      // words only: no frozen line breaks when the brand face swaps in
      const split = new SplitText('[data-hero-title]', { type: 'words', mask: 'words' });
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
      // behind the opening loader its arch is the reveal, so no second curtain
      if (!isCovered()) {
        tl.fromTo('[data-hero-media]', { clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: 1.3, ease: 'power4.inOut' });
      }
      tl.from('[data-hero-img]', { scale: 1.25, duration: 2.2, immediateRender: false }, 0)
        .from(split.words, { yPercent: 115, duration: 1.1, stagger: 0.06 }, 0.55)
        .from('[data-hero-copy]', { y: 18, opacity: 0, duration: 0.8, stagger: 0.12 }, 0.95);

      gsap.to('[data-hero-depth]', {
        yPercent: 14,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      });
      const stop = onReveal(() => tl.play());
      return () => { stop(); split.revert(); };
    },
    [loading],
  );

  if (loading) {
    return (
      <section ref={root} aria-busy="true" className="kx-wine grid h-[90svh] min-h-[520px] place-items-center">
        <img src="/image.svg" alt="" className="h-24 w-auto animate-pulse" />
      </section>
    );
  }

  const desktop = banner?.desktop_image_url || banner?.image_url || null;
  const mobile = banner?.mobile_image_url || desktop;
  const overlay = Math.min(Math.max(Number(banner?.overlay_opacity ?? 0.4), 0), 1);
  const rawHeight = String(banner?.banner_height ?? '90vh');
  const height = rawHeight.endsWith('vh') ? rawHeight : `${rawHeight}vh`;
  const title = banner?.title || 'Luxury handcrafted perfumes in oud, rose and amber';
  const hasImage = Boolean(desktop);

  return (
    <section ref={root} className={`on-dark kx-wine relative flex flex-col overflow-hidden md:min-h-[var(--hero-h)] md:flex-row ${hasImage ? '' : 'min-h-[var(--hero-h)]'}`} style={{ '--hero-h': `max(520px, ${height})` } as React.CSSProperties}>
      {hasImage ? (
        <div data-hero-media className="relative overflow-hidden md:absolute md:inset-0">
          <div data-hero-depth className="md:absolute md:inset-0">
            <picture>
              <source media="(min-width: 768px)" srcSet={desktop!} />
              <img data-hero-img src={mobile!} alt={banner?.title || 'Kalmat Fragrance'} {...{ fetchpriority: 'high' }} className="block max-h-[72svh] min-h-[260px] w-full object-cover md:h-full md:max-h-none" />
            </picture>
          </div>
          <div className="absolute inset-0" style={{ background: `rgb(42 3 11 / ${overlay})` }} />
          <div className="absolute inset-x-0 bottom-0 h-1/5 bg-gradient-to-t from-charcoal-2 to-transparent md:h-1/2 md:via-charcoal-2/50" />
        </div>
      ) : (
        /* No banner uploaded: the atelier photograph framed in the crest's arch. */
        <div data-hero-media className="absolute inset-0 lg:left-1/2">
          <div data-hero-depth className="kx-arch absolute inset-x-6 bottom-0 top-24 opacity-35 lg:inset-x-16 lg:opacity-100">
            <img data-hero-img src="/atelier.png" alt="" className="h-full w-full object-cover" />
          </div>
        </div>
      )}

      <div className={`kx-container relative z-10 flex flex-col justify-end md:pb-12 md:pt-32 ${hasImage ? 'py-8' : 'pb-10 pt-32'}`}>
        <div className={hasImage ? 'grid items-end gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-10' : 'lg:max-w-[46%]'}>
          <h1 data-hero-title className="kx-title max-w-[16em] pb-1 text-ivory" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.75rem)', lineHeight: 1.12 }}>{title}</h1>
          <div className={hasImage ? 'lg:justify-self-end' : 'mt-6'}>
            <p data-hero-copy className="max-w-md text-sm leading-relaxed text-ivory/90 sm:text-base">
              Kalmat Fragrance crafts perfumes in Pakistan using rare oud, rose and amber, for those who want an authentic, long-lasting signature scent.
            </p>
            <div data-hero-copy className="mt-6 flex flex-wrap gap-3">
              <Link to={banner?.button_link || '/shop'} className="kx-btn-citron group">
                {banner?.button_text || 'Shop the fragrances'}
                <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <Link to="/collections" className="kx-btn border border-ivory/45 text-ivory hover:bg-ivory/10">View collections</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
