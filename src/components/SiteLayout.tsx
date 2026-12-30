import { Suspense, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import CookieConsent from './CookieConsent';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';
import SmoothScroll from './animation/SmoothScroll';
import BrandLoader from './common/BrandLoader';
import { useMotion, gsap } from '@/lib/motion';

const FULL_BLEED = ['/'];

export default function SiteLayout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);

  const fullBleed = FULL_BLEED.some((p) => p === pathname || (p !== '/' && pathname.startsWith(p)));

  // Route transition: opacity only, so sticky and fixed descendants keep working.
  useMotion(main, (el) => {
    gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power1.out', clearProps: 'opacity' });
  }, [pathname]);

  return (
    <div className="kx-store flex min-h-screen flex-col bg-ivory">
      <a href="#main" className="sr-only z-[200] bg-ivory px-4 py-3 text-sm focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <SmoothScroll />
      <SiteHeader />
      <main id="main" ref={main} className="flex-1" style={fullBleed ? undefined : { paddingTop: 'var(--header-h)' }}>
        <Suspense fallback={<BrandLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
      <CookieConsent />
    </div>
  );
}
