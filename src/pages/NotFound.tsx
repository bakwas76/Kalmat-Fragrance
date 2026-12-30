import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, SprayCan } from 'lucide-react';
import Seo from '../components/Seo';
import { gsap, useMotion } from '../lib/motion';

const MIST = Array.from({ length: 26 }, (_, i) => i);

/** 404: a perfume bottle stands in for the zero and sprays the lost page away. */
export default function NotFound() {
  const ref = useRef<HTMLElement>(null);
  const spray = useRef<() => void>();

  useMotion(ref, (root) => {
    const puff = () => {
      gsap.timeline()
        .to('[data-cap]', { y: 10, duration: 0.12, yoyo: true, repeat: 1, ease: 'power2.in' })
        .fromTo('[data-mist]',
          { x: 0, y: 0, scale: 0.2, autoAlpha: 0.9 },
          {
            x: () => gsap.utils.random(40, 210),
            y: () => gsap.utils.random(-120, 50),
            scale: () => gsap.utils.random(0.8, 3),
            autoAlpha: 0,
            duration: () => gsap.utils.random(1, 2.2),
            ease: 'power2.out',
            stagger: 0.015,
            immediateRender: false,
            overwrite: true,
          }, 0.1)
        .to('[data-bottle]', { rotate: -5, duration: 0.15, yoyo: true, repeat: 1 }, 0);
    };
    spray.current = puff;

    gsap.timeline({ defaults: { ease: 'expo.out', duration: 1 } })
      .from('[data-four="l"]', { xPercent: -160, rotate: -90, autoAlpha: 0 })
      .from('[data-four="r"]', { xPercent: 160, rotate: 90, autoAlpha: 0 }, 0)
      .from('[data-bottle]', { y: -260, autoAlpha: 0, duration: 1.1, ease: 'bounce.out' }, 0.25)
      .from('[data-line]', { y: 30, autoAlpha: 0, stagger: 0.12 }, 0.8)
      .add(puff, 1.3);
    gsap.to('[data-four]', { y: -16, duration: 2.6, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.5, delay: 1.2 });
    gsap.to('[data-ring]', { scale: 1.12, autoAlpha: 0.15, duration: 3, repeat: -1, yoyo: true, ease: 'sine.inOut', stagger: 0.4 });
    const loop = gsap.to({}, { duration: 4.5, repeat: -1, onRepeat: puff });

    // Numbers lean toward the pointer for a little depth.
    const tilt = gsap.quickTo(root.querySelector('[data-stage]'), 'x', { duration: 0.8, ease: 'power3.out' });
    const move = (e: PointerEvent) => tilt((e.clientX / window.innerWidth - 0.5) * 36);
    window.addEventListener('pointermove', move);
    return () => { loop.kill(); window.removeEventListener('pointermove', move); };
  });

  return (
    <>
      <Seo title="Page Not Found" />
      <section ref={ref} className="kx-wine relative flex min-h-[82svh] flex-col items-center justify-center overflow-hidden px-5 py-14 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
          {['h-[34rem] w-[22rem]', 'h-[44rem] w-[32rem]', 'h-[54rem] w-[42rem]'].map((size) => (
            <span key={size} data-ring className={`col-start-1 row-start-1 rounded-t-full border border-ivory/10 ${size}`} />
          ))}
        </div>

        <div data-stage className="relative flex items-end justify-center gap-3 kx-citron-text sm:gap-8">
          <span data-four="l" aria-hidden="true" className="inline-block font-display text-[7rem] leading-none sm:text-[13rem]">4</span>
          <div aria-hidden="true" onClick={() => spray.current?.()} data-bottle className="relative block cursor-pointer w-24 origin-bottom sm:w-40">
            {MIST.map((i) => <span key={i} data-mist className="pointer-events-none invisible absolute left-1/2 top-3 h-2 w-2 rounded-full bg-ivory/80 blur-[1px]" />)}
            <svg viewBox="0 0 120 180" className="w-full" fill="none" stroke="currentColor" strokeWidth="2.5">
              <g data-cap>
                <rect x="42" y="6" width="36" height="30" rx="3" fill="currentColor" />
              </g>
              <path d="M50 36v14M70 36v14" />
              <path d="M24 64q0-14 14-14h44q14 0 14 14v98q0 12-12 12H36q-12 0-12-12Z" />
              <path d="M32 112q28-12 56 0v48q0 6-6 6H38q-6 0-6-6Z" fill="currentColor" opacity="0.22" stroke="none" />
              <path d="M40 66v60" opacity="0.5" />
            </svg>
          </div>
          <span data-four="r" aria-hidden="true" className="inline-block font-display text-[7rem] leading-none sm:text-[13rem]">4</span>
        </div>

        <h1 data-line className="relative mt-8 font-display text-3xl kx-citron-text sm:text-5xl">Page Not Found</h1>
        <p data-line className="relative mt-4 max-w-md text-sm font-light text-ivory/90 sm:text-base">The page you're looking for has drifted away like a forgotten scent. Let's guide you back.</p>
        <div data-line className="relative mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <Link to="/" className="kx-btn-citron">Return Home <ArrowRight size={14} /></Link>
          <Link to="/shop" className="kx-btn border border-ivory/45 text-ivory hover:bg-ivory/10">Browse Fragrances</Link>
          <button type="button" onClick={() => spray.current?.()} className="kx-btn text-ivory/80 hover:text-ivory motion-reduce:hidden"><SprayCan size={15} /> Spray</button>
        </div>
      </section>
    </>
  );
}
