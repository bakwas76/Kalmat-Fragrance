/*
 * DepthCarousel, adapted from React Bits (https://reactbits.dev), (c) 2026 David Haz.
 * MIT + Commons Clause, see ./LICENSE.md.
 * Changes: controlled by the parent, the page keeps its vertical wheel scroll,
 * no blur or autoplay, arch-shaped cards in brand colours.
 */
import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { gsap } from 'gsap';

export interface DepthItem {
  key: string;
  image: string | null;
  alt: string;
}

interface Props {
  items: DepthItem[];
  index: number;
  onIndexChange: (index: number) => void;
  /** tapping the card that is already in front */
  onOpen: (index: number) => void;
  cardWidth: number;
  cardHeight: number;
  spread: number;
}

const DEPTH = 210;
const VISIBLE = 3;

export default function DepthCarousel({ items, index, onIndexChange, onOpen, cardWidth, cardHeight, spread }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const pos = useRef(index);
  const scale = useRef(1);
  const tween = useRef<gsap.core.Tween>();
  const drag = useRef<{ x: number; start: number; lastX: number; lastT: number; v: number; moved: boolean; id: number } | null>(null);
  const suppressClick = useRef(false);
  const count = items.length;

  const wrap = useCallback((i: number) => ((i % count) + count) % count, [count]);

  const layout = useCallback(() => {
    for (let i = 0; i < count; i++) {
      const el = cards.current[i];
      if (!el) continue;
      let d = wrap(i - pos.current);
      if (d > count / 2) d -= count;
      const back = Math.max(0, d);
      const shown = Math.abs(d) <= VISIBLE + 0.5;
      const opacity = !shown ? 0 : d < 0 ? Math.max(0, 1 + d) : 1;
      el.style.transform = `translate(-50%, -50%) scale(${scale.current}) translateX(${spread * d}px) translateZ(${-DEPTH * d}px) rotateY(${16 * Math.min(Math.max(d, 0), 1)}deg)`;
      el.style.opacity = String(opacity);
      el.style.zIndex = String(Math.round(200 - d * 10));
      el.style.pointerEvents = opacity > 0.05 ? 'auto' : 'none';
      (el.lastElementChild as HTMLElement).style.opacity = String(Math.min(back * 0.3, 0.8));
    }
  }, [count, spread, wrap]);

  // glide to whichever card the parent selected, taking the short way round
  const glide = useCallback((target: number) => {
    tween.current?.kill();
    let delta = wrap(target - pos.current);
    if (delta > count / 2) delta -= count;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const proxy = { p: pos.current };
    tween.current = gsap.to(proxy, {
      p: pos.current + delta,
      duration: reduce ? 0 : 0.75,
      ease: 'power3.out',
      onUpdate: () => { pos.current = proxy.p; layout(); },
    });
  }, [count, layout, wrap]);

  useEffect(() => {
    glide(index);
    return () => { tween.current?.kill(); };
  }, [index, glide]);

  useEffect(() => {
    const el = root.current!;
    const ro = new ResizeObserver(() => {
      scale.current = Math.min(1, Math.max(0.5, el.clientWidth / (cardWidth + spread * 3 + 24)), el.clientHeight / (cardHeight + 20));
      layout();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [cardWidth, cardHeight, spread, layout]);

  const settle = (target: number) => {
    const next = wrap(Math.round(target));
    if (next === index) glide(next);
    else onIndexChange(next);
  };

  const onPointerDown = (e: PointerEvent) => {
    suppressClick.current = false;
    if (count < 2) return;
    tween.current?.kill();
    drag.current = { x: e.clientX, start: pos.current, lastX: e.clientX, lastT: performance.now(), v: 0, moved: false, id: e.pointerId };
  };
  const step = () => Math.max(cardWidth * 0.55 * scale.current, 40);
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      root.current?.setPointerCapture(d.id);
    }
    if (!d.moved) return;
    const now = performance.now();
    d.v = (e.clientX - d.lastX) / Math.max(now - d.lastT, 1);
    d.lastX = e.clientX;
    d.lastT = now;
    pos.current = d.start - dx / step();
    layout();
  };
  const onPointerEnd = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    suppressClick.current = d.moved;
    if (!d.moved) { glide(index); return; }
    settle(pos.current - (d.v * 180) / step());
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); onIndexChange(wrap(index - 1)); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); onIndexChange(wrap(index + 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); onOpen(index); }
  };

  return (
    <div
      ref={root}
      role="group"
      aria-roledescription="carousel"
      aria-label="Best seller photographs"
      tabIndex={0}
      className="relative h-full w-full cursor-grab touch-pan-y select-none [perspective:1400px] focus-visible:rounded-2xl active:cursor-grabbing"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={onKeyDown}
    >
      <div className="absolute inset-0 [transform-style:preserve-3d]">
        {items.map((item, i) => (
          <div
            key={item.key}
            ref={(el) => { cards.current[i] = el; }}
            aria-hidden={i !== index}
            onClick={() => {
              if (suppressClick.current) return;
              if (i === index) onOpen(i);
              else onIndexChange(i);
            }}
            className="absolute left-1/2 top-1/2 cursor-pointer overflow-hidden bg-charcoal-2 shadow-luxe"
            style={{ width: cardWidth, height: cardHeight, borderRadius: `${cardWidth / 2}px ${cardWidth / 2}px 16px 16px` }}
          >
            {item.image ? (
              <img src={item.image} alt={item.alt} draggable={false} className="pointer-events-none h-full w-full object-cover" />
            ) : (
              <span className="grid h-full w-full place-items-center font-brand text-7xl text-ivory/30">K</span>
            )}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-charcoal-2 opacity-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
