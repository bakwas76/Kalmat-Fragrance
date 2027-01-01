import { useRef, type PointerEvent } from 'react';
import { ArrowUpRight, Facebook, Instagram } from 'lucide-react';
import { BRAND } from '@/lib/constants';
import { gsap, useMotion } from '@/lib/motion';

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.6 3h-3.2v12.4a3.1 3.1 0 1 1-2.2-2.97V9.1a6.3 6.3 0 1 0 5.4 6.24V9.6a8.2 8.2 0 0 0 4.6 1.4V7.9a5 5 0 0 1-4.6-4.9Z" />
    </svg>
  );
}

const LINKS = [
  { name: 'Instagram', handle: '@kalmatfragrance', href: BRAND.instagram, Icon: Instagram },
  { name: 'TikTok', handle: '@kalmatfragrance', href: BRAND.tiktok, Icon: TikTokIcon },
  { name: 'Facebook', handle: 'Kalmat Fragrance', href: BRAND.facebook, Icon: Facebook },
];

// the yellow flood starts exactly where the pointer or finger is
function aim(e: PointerEvent<HTMLElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - box.top}px`);
}

const FACE = 'flex h-full items-center gap-5 p-6 md:flex-col md:justify-center md:gap-4 md:py-14 md:text-center';

/** Three tiles in the two brand colours: the colours swap in a circle that grows from your pointer. */
export default function SocialWorld() {
  const root = useRef<HTMLElement>(null);
  useMotion(root, () => {
    gsap.from('[data-social]', { y: 48, opacity: 0, duration: 0.9, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '[data-socials]', start: 'top 85%' } });
  });

  return (
    <section ref={root} className="on-dark kx-section-sm bg-[var(--brand-secondary)] text-center text-[var(--brand-primary)]">
      <div className="kx-container">
        <h2 className="kx-title">Follow our world</h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed">Behind the scenes from the Kalmat atelier: new launches, notes and the craft behind each composition.</p>

        <ul data-socials className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          {LINKS.map(({ name, handle, href, Icon }) => {
            const face = (
              <>
                <Icon className="h-10 w-10 shrink-0 md:h-16 md:w-16" />
                <span className="min-w-0 flex-1 text-left md:flex-none md:text-center">
                  <span className="block font-display text-3xl md:text-4xl">{name}</span>
                  <span className="block break-words text-sm">{handle}</span>
                </span>
                <ArrowUpRight aria-hidden className="h-6 w-6 shrink-0 transition-transform duration-300 group-hover:rotate-45" />
              </>
            );
            return (
              <li key={name} data-social>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${name}: ${handle}`}
                  onPointerEnter={aim}
                  onPointerDown={aim}
                  onPointerLeave={aim}
                  className="group relative block h-full overflow-hidden rounded-[28px] border-2 border-[var(--brand-primary)] transition-transform duration-200 active:scale-[0.97]"
                >
                  <span className={FACE}>{face}</span>
                  <span
                    aria-hidden
                    className={`${FACE} absolute inset-0 bg-[var(--brand-primary)] text-[var(--brand-secondary)] transition-[clip-path] duration-500 ease-out [clip-path:circle(0%_at_var(--x,50%)_var(--y,50%))] group-focus-visible:[clip-path:circle(150%_at_var(--x,50%)_var(--y,50%))] group-active:[clip-path:circle(150%_at_var(--x,50%)_var(--y,50%))] motion-reduce:transition-none [@media(hover:hover)]:group-hover:[clip-path:circle(150%_at_var(--x,50%)_var(--y,50%))]`}
                  >
                    {face}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
