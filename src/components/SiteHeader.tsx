import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Heart, ShoppingBag, User, Menu, ChevronDown } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/types';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { useAuth } from '@/contexts/AuthContext';
import { useMotion, gsap } from '@/lib/motion';
import { useScrollLock } from '@/lib/scroll';
import BrandMark from './BrandMark';
import AnnouncementBanner from './AnnouncementBanner';
import SearchOverlay from './navigation/SearchOverlay';
import MobileMenu from './navigation/MobileMenu';
import AccountMenu from './navigation/AccountMenu';
import { NAV, SHOP_LINKS } from './navigation/links';

const TRANSPARENT_PATHS = ['/'];

export default function SiteHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const { itemCount } = useCart();
  const { productIds } = useWishlist();
  const { user, profile, isAdmin, signOut } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  const transparent = TRANSPARENT_PATHS.includes(location.pathname) && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 56);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) setTimeout(() => searchRef.current?.focus(), 60);
  }, [searchOpen]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from('products')
        .select('*')
        .or(`name.ilike.%${query}%,description.ilike.%${query}%,brand.ilike.%${query}%`)
        .limit(6);
      setResults((data as Product[]) || []);
      setSearching(false);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => { setMobileOpen(false); setAccountOpen(false); setShopOpen(false); setSearchOpen(false); }, [location.pathname, location.search]);

  // Publish the header height (announcement bar included) so pages can offset correctly.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useScrollLock(mobileOpen, () => setMobileOpen(false));
  useScrollLock(searchOpen, () => setSearchOpen(false));

  // Navbar entrance: crest, then links left to right, then actions. Runs once.
  useMotion(headerRef, () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out', duration: 0.9 } });
    tl.from('[data-nav="brand"]', { yPercent: -60, opacity: 0 })
      .from('[data-nav="link"]', { yPercent: 110, stagger: 0.07 }, '-=0.6')
      .from('[data-nav="action"]', { autoAlpha: 0, stagger: 0.05 }, '-=0.75');
  });

  const onSignOut = async () => {
    await signOut();
    setAccountOpen(false);
    navigate('/');
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
      setQuery('');
    }
  };

  const iconCls = 'relative grid h-11 w-10 place-items-center text-ivory transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:scale-95 sm:w-11';
  const isActive = (to: string) => (to === '/' ? location.pathname === '/' : location.pathname.startsWith(to));

  return (
    <>
      <header ref={headerRef} className="fixed inset-x-0 top-0 z-50">
        <AnnouncementBanner />
        <div
          className={`on-dark transition-[background-color,box-shadow] duration-500 ${
            transparent
              ? 'bg-gradient-to-b from-charcoal-2/85 via-charcoal-2/40 to-transparent'
              : 'bg-charcoal shadow-[0_12px_30px_-18px_rgb(42_3_11/0.7)]'
          }`}
        >
          <div className="kx-container">
            <nav aria-label="Main" className={`flex items-center justify-between gap-2 transition-[padding] duration-500 ${scrolled ? 'py-1.5' : 'py-3'}`}>
              <Link to="/" data-nav="brand" className="flex shrink-0 items-center" aria-label="Kalmat Fragrance home">
                <BrandMark size="nav" />
              </Link>

              <ul className="hidden flex-1 items-center justify-center gap-9 lg:flex xl:gap-12">
                {NAV.map((l) => {
                  const active = isActive(l.to);
                  const hasMenu = l.to === '/shop';
                  return (
                    <li
                      key={l.to}
                      className="relative"
                      onMouseEnter={hasMenu ? () => setShopOpen(true) : undefined}
                      onMouseLeave={hasMenu ? () => setShopOpen(false) : undefined}
                      onBlur={hasMenu ? (e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setShopOpen(false); } : undefined}
                      onKeyDown={hasMenu ? (e) => { if (e.key === 'Escape') setShopOpen(false); } : undefined}
                    >
                      <span className="flex items-center gap-1">
                        <span className="block overflow-hidden pb-2 pt-1">
                          <Link data-nav="link" to={l.to} aria-current={active ? 'page' : undefined} className="group relative block text-[11px] font-medium uppercase tracking-[0.24em] text-ivory">
                            {l.label}
                            <span aria-hidden className={`absolute -bottom-2 left-0 h-px w-full origin-left bg-ivory transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] ${active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}`} />
                          </Link>
                        </span>
                        {hasMenu && (
                          <button type="button" aria-label="Shop menu" aria-expanded={shopOpen} onClick={() => setShopOpen((o) => !o)} className="grid h-8 w-6 place-items-center text-ivory">
                            <ChevronDown size={13} className={`transition-transform duration-300 ${shopOpen ? 'rotate-180' : ''}`} />
                          </button>
                        )}
                      </span>
                      {hasMenu && (
                        <div className={`absolute left-1/2 top-full w-56 -translate-x-1/2 pt-3 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${shopOpen ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'}`}>
                          <ul className="border border-ivory/15 bg-charcoal-2 py-2 shadow-luxe">
                            {SHOP_LINKS.map((s) => (
                              <li key={s.to}>
                                <Link to={s.to} className="block px-6 py-3 text-sm text-ivory/80 transition-[padding,color,background-color] duration-300 hover:bg-gold hover:pl-8 hover:text-ivory">
                                  {s.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="flex shrink-0 items-center sm:gap-1">
                <button data-nav="action" onClick={() => setSearchOpen(true)} className={iconCls} aria-label="Search">
                  <Search size={19} strokeWidth={1.4} />
                </button>

                <div data-nav="action" className="relative hidden sm:block" ref={accountRef}>
                  <button
                    onClick={() => {
                      if (!user) { navigate('/login'); return; }
                      if (window.innerWidth < 1024) setMobileOpen(true);
                      else setAccountOpen((o) => !o);
                    }}
                    className={iconCls}
                    aria-label="Account"
                    aria-expanded={user ? accountOpen : undefined}
                  >
                    <User size={19} strokeWidth={1.4} />
                  </button>
                  {user && (
                    <AccountMenu
                      open={accountOpen}
                      name={profile?.full_name || 'Member'}
                      email={user.email}
                      isAdmin={isAdmin}
                      onClose={() => setAccountOpen(false)}
                      onSignOut={onSignOut}
                    />
                  )}
                </div>

                <Link data-nav="action" to="/wishlist" className={iconCls} aria-label={`Wishlist, ${productIds.length} items`}>
                  <Heart size={19} strokeWidth={1.4} />
                  {productIds.length > 0 && <Dot count={productIds.length} />}
                </Link>

                <Link data-nav="action" to="/cart" className={iconCls} aria-label={`Cart, ${itemCount} items`}>
                  <ShoppingBag size={19} strokeWidth={1.4} />
                  {itemCount > 0 && <Dot count={itemCount} />}
                </Link>

                <button data-nav="action" className={`${iconCls} lg:hidden`} onClick={() => setMobileOpen(true)} aria-label="Menu" aria-expanded={mobileOpen}>
                  <Menu size={22} strokeWidth={1.5} />
                </button>
              </div>
            </nav>
          </div>
        </div>
      </header>

      <SearchOverlay
        open={searchOpen}
        inputRef={searchRef}
        query={query}
        results={results}
        searching={searching}
        onQuery={setQuery}
        onSubmit={submitSearch}
        onClose={() => { setSearchOpen(false); setQuery(''); }}
      />

      <MobileMenu
        open={mobileOpen}
        signedIn={Boolean(user)}
        isAdmin={isAdmin}
        onClose={() => setMobileOpen(false)}
        onSignOut={onSignOut}
      />
    </>
  );
}

function Dot({ count }: { count: number }) {
  return (
    <span key={count} className="kx-anim-scale-in absolute right-0.5 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-ivory px-1 text-[9px] font-semibold text-charcoal">
      {count}
    </span>
  );
}
