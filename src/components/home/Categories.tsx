import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Category } from '@/types';
import SectionHead from './SectionHead';
import { gsap, useMotion } from '@/lib/motion';

/** Motion: images wipe in from alternating sides, like drawers opening. */
export default function Categories({ categories }: { categories: Category[] }) {
  const root = useRef<HTMLElement>(null);
  useMotion(
    root,
    (el) => {
      gsap.utils.toArray<HTMLElement>('[data-tile]', el).forEach((tile, i) => {
        gsap.fromTo(
          tile,
          { clipPath: i % 2 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0% 0 0%)', duration: 1, ease: 'power4.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: tile, start: 'top 88%' } },
        );
      });
    },
    [categories.length],
  );

  if (!categories.length) return null;
  return (
    <section ref={root} className="kx-section">
      <div className="kx-container">
        <SectionHead title="Find your family" lead="Choose by the character you want to leave behind." />
        <ul className="mt-12 grid gap-3 sm:gap-5 md:grid-cols-6">
          {categories.map((c, i) => (
            <li key={c.id} data-tile className={`${categories.length % 2 && i === categories.length - 1 ? 'md:col-span-6' : i % 4 === 0 || i % 4 === 3 ? 'md:col-span-4' : 'md:col-span-2'}`}>
              <Link to={`/shop?category=${c.slug}`} className="group relative block h-52 overflow-hidden bg-charcoal md:h-80">
                {c.image_url && (
                  <img src={c.image_url} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover opacity-90 transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110" />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-charcoal-2/90 via-charcoal-2/25 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-ivory">
                  <span className="min-w-0">
                    <span className="block font-brand text-3xl sm:text-4xl">{c.name}</span>
                    {c.description && <span className="mt-1 line-clamp-1 max-w-md text-xs text-ivory/80">{c.description}</span>}
                  </span>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ivory/60 transition-colors group-hover:bg-ivory group-hover:text-charcoal">
                    <ArrowUpRight size={18} />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
