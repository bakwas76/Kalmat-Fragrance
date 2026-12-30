import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { ScrollTrigger } from '@/lib/motion';
import { setLenis, getLenis } from '@/lib/scroll';

/**
 * One Lenis instance for the storefront. Wheel/trackpad only: touch keeps the
 * native scroll, and Lenis itself turns smoothing off for reduced motion.
 */
export default function SmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    const lenis = new Lenis({ autoRaf: true, lerp: 0.11, anchors: true, allowNestedScroll: true });
    lenis.on('scroll', ScrollTrigger.update);
    setLenis(lenis);

    // Data and images arrive after mount: keep trigger positions honest.
    let timer = 0;
    let lastHeight = document.body.scrollHeight;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (document.body.scrollHeight !== lastHeight) {
          lastHeight = document.body.scrollHeight;
          ScrollTrigger.refresh();
        }
      }, 200);
    });
    ro.observe(document.body);

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  useEffect(() => {
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
