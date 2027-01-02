import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Instagram, Facebook, Twitter, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/contexts/ToastContext';
import { BRAND } from '@/lib/constants';
import { useStoreSettings } from '@/lib/storeSettings';
import BrandMark from './BrandMark';
import Newsletter from './layout/Newsletter';
import { gsap, useMotion } from '@/lib/motion';

export default function SiteFooter() {
  const settings = useStoreSettings();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  const root = useRef<HTMLElement>(null);

  // Closing sequence: the wordmark rises out of the floor as the page ends.
  useMotion(root, () => {
    gsap.from('[data-closing]', { yPercent: 70, ease: 'none', scrollTrigger: { trigger: '[data-closing-box]', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  });

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    const { error } = await supabase.from('newsletter_subscribers').insert({ email: email.trim() });
    setBusy(false);
    if (error) {
      toast(error.code === '23505' ? 'You are already on the list' : 'Could not subscribe. Try again.', 'error');
      return;
    }
    toast('Welcome to the Kalmat circle');
    setEmail('');
  };

  return (
    <footer ref={root} className="kx-wine">
      <Newsletter email={email} busy={busy} onEmail={setEmail} onSubmit={subscribe} />

      {/* Main footer grid */}
      <div className="kx-container py-20">
        <div className="grid gap-14 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand story */}
          <div className="lg:col-span-1">
            <BrandMark size="footer" tone="light" />
            <p className="mt-7 max-w-xs text-sm font-light leading-relaxed text-ivory/75">
              Handcrafted luxury fragrances composed with the world's rarest essences. The art of perfumery, refined for the modern connoisseur.
            </p>
            <div className="mt-8 flex gap-3">
              {[Instagram, Facebook, Twitter].map((Icon, i) => (
                <a key={i} aria-label={['Instagram', 'Facebook', 'Twitter'][i]} href={[BRAND.instagram, BRAND.facebook, BRAND.twitter][i]} target="_blank" rel="noopener noreferrer" className="grid h-11 w-11 place-items-center rounded-full border border-ivory/30 text-ivory transition-all duration-300 hover:bg-ivory hover:text-charcoal">
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="mb-6 font-display text-2xl text-ivory">Explore</h3>
            <ul className="space-y-4">
              {[{ l: 'Shop All', t: '/shop' }, { l: 'Collections', t: '/collections' }, { l: 'Best Sellers', t: '/shop?sort=best' }, { l: 'New Arrivals', t: '/shop?sort=new' }, { l: 'Track Order', t: '/track-order' }].map((i) => (
                <li key={i.t}><Link to={i.t} className="text-sm font-light text-ivory/75 transition-colors duration-300 hover:text-ivory hover:underline">{i.l}</Link></li>
              ))}
            </ul>
          </div>

          {/* Care */}
          <div>
            <h3 className="mb-6 font-display text-2xl text-ivory">Client Care</h3>
            <ul className="space-y-4">
              {[{ l: 'My Account', t: '/account' }, { l: 'Order History', t: '/account/orders' }, { l: 'Wishlist', t: '/wishlist' }, { l: 'Privacy Policy', t: '/privacy-policy' }, { l: 'Terms & Conditions', t: '/terms' }].map((i) => (
                <li key={i.t}><Link to={i.t} className="text-sm font-light text-ivory/75 transition-colors duration-300 hover:text-ivory hover:underline">{i.l}</Link></li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-6 font-display text-2xl text-ivory">Visit and contact</h3>
            <ul className="space-y-5 text-sm font-light text-ivory/75">
              <li className="flex items-start gap-3"><MapPin size={16} className="mt-0.5 shrink-0 text-gold-light" /><span>{BRAND.address}</span></li>
              <li className="flex items-center gap-3"><Phone size={16} className="shrink-0 text-gold-light" /><a href={`tel:${settings.support_phone}`} className="transition-colors hover:text-ivory hover:underline">{settings.support_phone}</a></li>
              <li className="flex items-center gap-3"><Mail size={16} className="shrink-0 text-gold-light" /><a href={`mailto:${settings.support_email}`} className="transition-colors hover:text-ivory hover:underline">{settings.support_email}</a></li>
            </ul>
            <Link to="/contact" className="mt-7 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase text-gold-light transition-all hover:gap-2.5" style={{ letterSpacing: '0.28em' }}>
              Contact <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      <div data-closing-box aria-hidden className="kx-container overflow-hidden">
        <p data-closing className="whitespace-nowrap text-center font-brand text-[min(22vw,21rem)] leading-[0.82] text-ivory/90">Kalmat</p>
      </div>

      {/* Bottom */}
      <div className="border-t border-ivory/10">
        <div className="kx-container flex flex-col items-center justify-between gap-4 py-8 text-center sm:flex-row sm:text-left">
          <p className="text-xs font-light text-ivory/65">© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
          <div className="h-px w-20 bg-gradient-to-r from-transparent via-ivory/60 to-transparent" />
          <p className="text-xs font-light text-ivory/65">Composed with intention in Pakistan.</p>
        </div>
      </div>
    </footer>
  );
}
