import type { FormEvent, RefObject } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import type { Product } from '@/types';
import { formatPrice } from '@/lib/format';

interface Props {
  open: boolean;
  inputRef: RefObject<HTMLInputElement>;
  query: string;
  results: Product[];
  searching: boolean;
  onQuery: (v: string) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

const Note = ({ children }: { children: React.ReactNode }) => (
  <p className="py-10 text-center text-sm text-ink-soft" role="status">{children}</p>
);

export default function SearchOverlay({ open, inputRef, query, results, searching, onQuery, onSubmit, onClose }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] bg-charcoal-2/70" onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.45, ease: [0.76, 0, 0.24, 1] }}
            className="bg-ivory shadow-luxe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto w-full max-w-3xl px-5 pb-6 pt-6 sm:pt-12">
              <form onSubmit={onSubmit} role="search" className="kx-search flex items-center gap-3 border-b-2 border-gold pb-3">
                <Search size={22} className="shrink-0 text-gold" strokeWidth={1.5} />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => onQuery(e.target.value)}
                  placeholder="Search fragrances"
                  aria-label="Search fragrances"
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent font-display text-2xl text-charcoal placeholder:text-ink-mute focus:outline-none sm:text-4xl"
                />
                <button type="button" onClick={onClose} aria-label="Close search" className="grid h-11 w-11 shrink-0 place-items-center text-charcoal">
                  <X size={22} strokeWidth={1.5} />
                </button>
              </form>

              <div className="max-h-[60svh] overflow-y-auto overflow-x-hidden" data-lenis-prevent>
                {!query.trim() && <Note>Search by name, brand or description, then press Enter to see all matches.</Note>}
                {searching && <Note>Searching…</Note>}
                {!searching && query.trim() && results.length === 0 && <Note>Nothing matches “{query}”. Try a shorter word.</Note>}
                {!searching &&
                  results.map((p, i) => (
                    <Link
                      key={p.id}
                      to={`/product/${p.slug}`}
                      onClick={onClose}
                      style={{ animationDelay: `${i * 45}ms` }}
                      className="kx-anim-fade-up group flex items-center gap-4 border-b border-line py-3 pr-2"
                    >
                      <span className="h-16 w-14 shrink-0 overflow-hidden bg-ivory-3">
                        {p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-brand text-xl text-charcoal">{p.name}</span>
                        <span className="block truncate text-xs text-ink-mute">
                          {p.brand}
                          {p.volume_ml ? ` · ${p.volume_ml}ml` : ''}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm text-gold">{formatPrice(p.price)}</span>
                      <ArrowRight size={15} className="shrink-0 text-gold transition-transform group-hover:translate-x-1" />
                    </Link>
                  ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
