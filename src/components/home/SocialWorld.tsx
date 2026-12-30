import { useRef } from 'react';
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

/** Motion: ruled lines draw across, one row after another. */
export default function SocialWorld() {
  const root = useRef<HTMLElement>(null);
  useMotion(root, () => {
    gsap.from('[data-rule]', { scaleX: 0, transformOrigin: 'left', duration: 1.2, stagger: 0.18, ease: 'power4.inOut', scrollTrigger: { trigger: root.current, start: 'top 80%' } });
  });
  return (
    <section ref={root} className="kx-section-sm bg-ivory-2">
      <div className="kx-container grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="font-display text-4xl text-charcoal sm:text-5xl">Follow our world</h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">Behind the scenes from the Kalmat atelier: new launches, notes and the craft behind each composition.</p>
        </div>
        <ul>
          {LINKS.map(({ name, handle, href, Icon }) => (
            <li key={name}>
              <span data-rule aria-hidden className="block h-px bg-gold/45" />
              <a href={href} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-4 px-2 py-5 text-charcoal transition-colors duration-300 hover:bg-gold hover:text-ivory">
                <Icon className="h-5 w-5" />
                <span className="font-display text-2xl">{name}</span>
                <span className="ml-auto text-xs">{handle}</span>
                <ArrowUpRight size={18} className="transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
