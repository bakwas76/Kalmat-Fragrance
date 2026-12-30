import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import BrandMark from '../BrandMark';
import { NAV, SHOP_LINKS } from './links';
import { gsap, useGSAP } from '@/lib/motion';

interface Props {
  open: boolean;
  signedIn: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onSignOut: () => void;
}

/** Full-screen wine sheet that unrolls from the top; links rise one by one. */
export default function MobileMenu({ open, signedIn, isAdmin, onClose, onSignOut }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline>();

  useGSAP(
    () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      tl.current = gsap
        .timeline({ paused: true, onReverseComplete: () => { gsap.set(root.current, { autoAlpha: 0 }); } })
        .fromTo(root.current, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.55, ease: 'power4.inOut' })
        .from('[data-row]', { yPercent: 105, duration: 0.6, stagger: 0.05, ease: 'expo.out' }, '-=0.2')
        .from('[data-foot]', { opacity: 0, duration: 0.3 }, '-=0.35');
      if (reduce) tl.current.timeScale(100);
      gsap.set(root.current, { autoAlpha: 0 });
    },
    { scope: root },
  );

  useGSAP(
    () => {
      if (open) {
        gsap.set(root.current, { autoAlpha: 1 });
        tl.current?.play();
      }
      else tl.current?.reverse();
    },
    { dependencies: [open] },
  );

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label="Menu" data-lenis-prevent className="on-dark kx-wine invisible fixed inset-0 z-[80] overflow-y-auto lg:hidden">
      <div className="flex min-h-full flex-col px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between py-3">
          <BrandMark size="nav" />
          <button onClick={onClose} aria-label="Close menu" className="grid h-11 w-11 place-items-center">
            <X size={24} />
          </button>
        </div>
        <nav aria-label="Mobile" className="mt-4 landscape:grid landscape:grid-cols-2 landscape:gap-x-8">
          {NAV.map((l) => (
            <span key={l.to} className="block overflow-hidden border-b border-ivory/15">
              <Link data-row to={l.to} onClick={onClose} className="block py-3 font-display text-4xl landscape:text-2xl">
                {l.label}
              </Link>
            </span>
          ))}
        </nav>
        <div data-foot className="mt-6 flex flex-wrap gap-2">
          {SHOP_LINKS.slice(1).map((s) => (
            <Link key={s.to} to={s.to} onClick={onClose} className="border border-ivory/30 px-4 py-2.5 text-xs">
              {s.label}
            </Link>
          ))}
        </div>
        <div data-foot className="mt-auto flex flex-col gap-3 pt-8">
          {signedIn ? (
            <>
              <Link to="/account" onClick={onClose} className="kx-btn-citron w-full">My account</Link>
              <Link to="/account/orders" onClick={onClose} className="kx-btn w-full border border-ivory/35">Orders</Link>
              {isAdmin && <Link to="/admin" onClick={onClose} className="kx-btn w-full border border-ivory/35">Admin panel</Link>}
              <button onClick={onSignOut} className="kx-btn w-full">Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={onClose} className="kx-btn-citron w-full">Sign in</Link>
              <Link to="/signup" onClick={onClose} className="kx-btn w-full border border-ivory/35">Create account</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
