import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { HeroBanner } from '@/types';
import { gsap, SplitText, useMotion } from '@/lib/motion';
import { onReveal } from '@/lib/splash';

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

  // The name rises, then scrolling pulls its letters apart while the picture grows into place.
  useMotion(
    root,
    () => {
      if (loading) return;
      const word = new SplitText('[data-word]', { type: 'chars' });
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: 'expo.out' } })
        .from(word.chars, { yPercent: 100, opacity: 0, duration: 1.2, stagger: 0.07 })
        .from('[data-hero-media]', { y: 120, opacity: 0, duration: 1.2 }, 0.3)
        .from('[data-hero-copy]', { y: 24, opacity: 0, duration: 0.8, stagger: 0.1 }, 0.7);

      const scroll = { trigger: root.current, start: 'top top', end: '+=600', scrub: 0.6 };
      const middle = (word.chars.length - 1) / 2;
      gsap.to(word.chars, { x: (i) => (i - middle) * window.innerWidth * 0.018, yPercent: -12, ease: 'none', scrollTrigger: scroll });
      gsap.fromTo('[data-hero-frame]', { scale: 0.9 }, { scale: 1, ease: 'none', scrollTrigger: scroll });
      const stop = onReveal(() => tl.play());
      return () => { stop(); word.revert(); };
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
    <section ref={root} style={{ '--hero-h': `max(420px, ${height})` } as React.CSSProperties} className="relative overflow-clip bg-ivory pb-14 pt-[calc(var(--header-h,80px)+12px)] text-gold">
      <p data-word aria-hidden className="select-none whitespace-nowrap text-center font-brand pt-[3.5vw] text-[23vw] leading-[0.95]">Kalmat</p>

      {/* the whole picture, never cropped, riding up over the name */}
      <div data-hero-media className="relative z-10 -mt-[6vw] px-4 md:px-12">
        <div className="relative mx-auto w-fit max-w-full">
        <div data-hero-frame className="relative mx-auto w-fit max-w-full origin-top overflow-hidden rounded-3xl shadow-[0_40px_80px_-30px_rgb(161_11_43/0.6)]">
          <picture>
            {hasImage && <source media="(min-width: 768px)" srcSet={desktop!} />}
            <img src={hasImage ? mobile! : '/atelier.png'} alt={banner?.title || 'Kalmat Fragrance'} {...{ fetchpriority: 'high' }} className="block h-auto max-h-[max(340px,min(var(--hero-h),calc(100svh-var(--header-h,80px)-16.5vw-92px)))] w-auto max-w-full" />
          </picture>
          {hasImage && <div aria-hidden className="absolute inset-0 bg-[var(--brand-secondary)]" style={{ opacity: overlay }} />}
        </div>
          <Link to={banner?.button_link || '/shop'} className="kx-btn-solid group !rounded-full absolute bottom-0 left-1/2 z-10 -translate-x-1/2 translate-y-1/2 whitespace-nowrap shadow-lg ring-4 ring-[var(--brand-primary)]">
              {banner?.button_text || 'Shop the fragrances'}
              <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
        </div>
      </div>

      <div className="kx-container mt-14 grid items-end gap-6 text-center md:grid-cols-[1.3fr_1fr] md:gap-12 md:text-left">
        <h1 data-hero-copy className="kx-title" style={{ fontSize: 'clamp(2.25rem, 4.6vw, 4.25rem)', lineHeight: 1.08 }}>{title}</h1>
        <div data-hero-copy>
          <p className="mx-auto max-w-md text-sm leading-relaxed sm:text-base md:mx-0">
            Kalmat Fragrance crafts perfumes in Pakistan using rare oud, rose and amber, for those who want an authentic, long-lasting signature scent.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">
            <Link to="/collections" className="kx-btn !rounded-full border border-gold text-gold transition-colors hover:bg-gold hover:text-ivory">View collections</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
