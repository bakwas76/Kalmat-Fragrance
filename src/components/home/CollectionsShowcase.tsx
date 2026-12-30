import { useEffect, useRef, useState } from 'react';
import type { Collection } from '@/types';
import SectionHead from './SectionHead';
import AccordionGallery from '@/components/reactbits/AccordionGallery';
import { gsap, useMotion } from '@/lib/motion';

const NARROW = '(max-width: 767px)';

/** Every collection side by side (stacked on phones); the chosen one opens up. */
export default function CollectionsShowcase({ collections }: { collections: Collection[] }) {
  const root = useRef<HTMLElement>(null);
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);

  useEffect(() => {
    const query = window.matchMedia(NARROW);
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useMotion(
    root,
    () => {
      gsap.from('[data-gallery]', {
        y: 70,
        autoAlpha: 0,
        duration: 1.1,
        ease: 'expo.out',
        scrollTrigger: { trigger: '[data-gallery]', start: 'top 85%' },
      });
    },
    [collections.length],
  );

  if (!collections.length) return null;
  // phones: the open panel plus one tappable band for each of the others
  const height = narrow ? Math.max(460, 330 + (collections.length - 1) * 92) : 560;

  return (
    <section ref={root} className="kx-section bg-ivory-3">
      <div className="kx-container">
        <SectionHead title="The collections" to="/collections" linkLabel="All collections" />
        <div data-gallery className="mt-10">
          <AccordionGallery
            vertical={narrow}
            height={height}
            items={collections.map((c) => ({
              key: c.id,
              label: c.name,
              link: `/shop?collection=${c.slug}`,
              image: c.image_url,
              description: c.description,
            }))}
          />
        </div>
      </div>
    </section>
  );
}
