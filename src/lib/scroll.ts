import type Lenis from 'lenis';
import { useEffect } from 'react';

let instance: Lenis | null = null;
export const setLenis = (l: Lenis | null) => { instance = l; };
export const getLenis = () => instance;

/** Lock page scroll while a drawer or overlay is open; Escape closes it. */
export function useScrollLock(open: boolean, onClose?: () => void) {
  useEffect(() => {
    if (!open) return;
    instance?.stop();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      instance?.start();
      window.removeEventListener('keydown', onKey);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
}
