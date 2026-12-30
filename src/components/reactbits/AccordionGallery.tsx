/*
 * AccordionGallery, adapted from React Bits (https://reactbits.dev), (c) 2026 David Haz.
 * MIT + Commons Clause, see ./LICENSE.md.
 * Changes: router links, touch-safe selection, always-visible names, description and
 * call to action in the open panel, brand styling.
 */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { gsap } from 'gsap';

export interface AccordionItem {
  key: string;
  label: string;
  link: string;
  image: string | null;
  description?: string | null;
}

interface Props {
  items: AccordionItem[];
  vertical: boolean;
  height: number;
}

const RATIO = 0.55; // share of the gallery taken by the open panel
const TILT = 5;

export default function AccordionGallery({ items, vertical, height }: Props) {
  const root = useRef<HTMLUListElement>(null);
  const panels = useRef<(HTMLLIElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const first = useRef(true);
  const count = items.length;

  const apply = useCallback(
    (animate: boolean) => {
      const el = root.current;
      if (!el) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration = animate && !reduce ? 0.7 : 0;
      const grow = count > 1 ? (RATIO * (count - 1)) / (1 - RATIO) : 1;
      const total = vertical ? el.clientHeight : el.clientWidth;
      // the photograph keeps one size, so panels uncover it instead of stretching it
      const media = Math.max(140, total * RATIO * 1.15);

      panels.current.slice(0, count).forEach((panel, i) => {
        if (!panel) return;
        const open = i === active;
        const rot = open || vertical || reduce ? 0 : i < active ? TILT : -TILT;
        gsap.to(panel, { flexGrow: open ? grow : 1, rotateY: rot, duration, ease: 'power3.out', overwrite: 'auto' });
        const img = panel.querySelector('[data-media]');
        const shift = Math.max(-1.5, Math.min(1.5, active - i)) * media * 0.03;
        gsap.to(img, {
          xPercent: -50,
          yPercent: -50,
          x: vertical || open ? 0 : shift,
          y: vertical && !open ? shift : 0,
          width: vertical ? '100%' : media,
          height: vertical ? Math.max(media, height * RATIO) : '100%',
          duration,
          ease: 'power3.out',
          overwrite: 'auto',
        });
        gsap.to(panel.querySelectorAll('[data-open]'), {
          autoAlpha: open ? 1 : 0,
          y: open ? 0 : 18,
          duration: open ? duration : duration * 0.4,
          delay: open && duration ? 0.18 : 0,
          stagger: open && duration ? 0.07 : 0,
          overwrite: 'auto',
        });
        gsap.to(panel.querySelector('[data-closed]'), { autoAlpha: open ? 0 : 1, duration: duration * 0.5, overwrite: 'auto' });
      });
    },
    [active, count, vertical, height],
  );

  useEffect(() => {
    apply(!first.current);
    first.current = false;
    const el = root.current!;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      apply(false);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [apply]);

  // a mouse opens a panel by hovering; a finger opens it with the first tap
  const onPointerEnter = (i: number) => (e: PointerEvent) => {
    if (e.pointerType === 'mouse') setActive(i);
  };
  const onClick = (i: number) => (e: MouseEvent) => {
    if (i === active || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setActive(i);
  };
  const onKeyDown = (i: number) => (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    panels.current[(i + step + count) % count]?.querySelector('a')?.focus();
  };

  return (
    <ul
      ref={root}
      className={`flex w-full gap-2.5 ${vertical ? 'flex-col' : 'flex-row [perspective:1400px]'}`}
      style={{ height }}
    >
      {items.map((item, i) => (
        <li
          key={item.key}
          ref={(el) => { panels.current[i] = el; }}
          className="relative min-h-0 min-w-0 flex-[1_1_0] overflow-hidden rounded-2xl bg-charcoal-2 shadow-luxe"
        >
          <Link
            to={item.link}
            onPointerEnter={onPointerEnter(i)}
            onClick={onClick(i)}
            onKeyDown={onKeyDown(i)}
            onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setActive(i); }}
            aria-label={`Shop ${item.label}`}
            className="on-dark absolute inset-0 block rounded-2xl focus-visible:outline-offset-[-6px]"
          >
            <span data-media className="absolute left-1/2 top-1/2 block h-full w-full -translate-x-1/2 -translate-y-1/2">
              {item.image ? (
                <img src={item.image} alt="" draggable={false} className="h-full w-full object-cover" />
              ) : (
                <span className="kx-wine grid h-full w-full place-items-center font-brand text-7xl text-ivory/30">K</span>
              )}
            </span>
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-charcoal-2 via-charcoal-2/45 to-transparent" />

            <span
              data-closed
              aria-hidden="true"
              className={`absolute font-brand text-2xl text-ivory ${
                vertical ? 'inset-0 grid place-items-center bg-charcoal-2/35' : 'bottom-6 left-1/2 -translate-x-1/2 rotate-180 whitespace-nowrap [writing-mode:vertical-rl]'
              }`}
            >
              {item.label}
            </span>

            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 block p-5 text-ivory md:p-8">
              <span data-open className="invisible block font-brand text-3xl leading-tight md:text-5xl">{item.label}</span>
              {item.description && (
                <span data-open className="invisible mt-3 line-clamp-2 max-w-md text-sm leading-relaxed text-ivory/85 md:line-clamp-3">
                  {item.description}
                </span>
              )}
              <span data-open className="invisible mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ivory px-5 text-xs font-semibold uppercase tracking-[0.18em] text-charcoal-2">
                Shop now <ArrowRight size={14} />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
