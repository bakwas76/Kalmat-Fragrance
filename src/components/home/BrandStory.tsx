import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BRAND } from '@/lib/constants';
import { gsap, SplitText, useMotion } from '@/lib/motion';

/** Motion: the two arches open and drift apart in depth, the seal turns, the story lights up as it is read. */
export default function BrandStory() {
  const root = useRef<HTMLElement>(null);
  useMotion(root, (el) => {
    const range = { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true };
    gsap.from('[data-frame]', { clipPath: 'inset(100% 0 0 0)', duration: 1.3, stagger: 0.2, ease: 'power4.inOut', scrollTrigger: { trigger: '[data-visual]', start: 'top 80%' } });
    gsap.fromTo('[data-small]', { y: 50 }, { y: -40, ease: 'none', scrollTrigger: range });
    gsap.fromTo('[data-seal]', { rotate: 0 }, { rotate: 220, ease: 'none', scrollTrigger: range });
    const split = SplitText.create('[data-story] p', {
      type: 'words',
      onSplit: (self) =>
        gsap.from(self.words, { opacity: 0.18, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '[data-story]', start: 'top 85%', end: 'bottom 60%', scrub: true } }),
    });
    return () => split.revert();
  });

  return (
    <section ref={root} className="on-dark kx-wine kx-section relative overflow-clip">
      <div className="kx-container grid items-center gap-16 lg:grid-cols-[1fr_1.05fr] lg:gap-24">
        <div data-visual className="relative mx-auto w-full max-w-md pb-14 pr-10 sm:pr-16">
          <div data-frame className="kx-arch relative aspect-[3/4] border border-ivory/20">
            <img src="/atelier.png" alt="A perfume bottle in warm light at the Kalmat atelier" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          </div>
          <div data-small className="absolute bottom-0 right-0 w-[46%]">
            <div data-frame className="kx-arch aspect-[3/4] border-4 border-charcoal-2 shadow-luxe">
              <img src="/sign up.png" alt="A Kalmat Extrait de Parfum bottle on stone" loading="lazy" decoding="async" className="h-full w-full object-cover object-[66%_center]" />
            </div>
          </div>
          <svg data-seal aria-hidden="true" viewBox="0 0 120 120" className="absolute -left-4 bottom-4 h-28 w-28 rounded-full bg-ivory text-charcoal shadow-luxe sm:h-32 sm:w-32">
            <path id="kx-seal-path" d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1 -86 0" fill="none" />
            <text fontSize="10.5" letterSpacing="2.4" fill="currentColor">
              <textPath href="#kx-seal-path" textLength="268">KALMAT FRAGRANCE • KARACHI •</textPath>
            </text>
            <path d="M60 40C68 53 76 61 76 70a16 16 0 1 1-32 0c0-9 8-17 16-30Z" fill="currentColor" />
          </svg>
        </div>

        <div>
          <h2 className="font-display text-3xl font-normal leading-tight kx-citron-text sm:text-4xl lg:text-5xl">The art of luxury perfumery</h2>
          <span aria-hidden="true" className="mt-6 block h-px w-16 bg-ivory/50" />
          <div data-story className="mt-6 max-w-xl space-y-4 text-base leading-[1.85] text-ivory">
            <p>Born from a passion for rare essences and the ancient craft of perfumery, Kalmat Fragrance creates compositions that transcend the ordinary. Each scent is a journey, from sun-drenched fields to the hands of those who appreciate true artistry.</p>
            <p>We believe a fragrance should not merely smell beautiful; it should tell a story, evoke a memory, and become an inseparable part of who you are.</p>
            <p className="text-sm">Every fragrance sold on this site is composed, quality-checked, and shipped directly by the {BRAND.name} team from {BRAND.address}.</p>
          </div>
          <Link to="/about" className="kx-btn-citron mt-9">Read our story <ArrowRight size={14} /></Link>
        </div>
      </div>
    </section>
  );
}
