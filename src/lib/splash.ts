/** Lets entrance animations wait until the opening loader starts to reveal the page. */
let covered =
  typeof window !== 'undefined' && !/^\/(admin|auth)/.test(window.location.pathname);
const waiting = new Set<() => void>();

export const isCovered = () => covered;

export function onReveal(cb: () => void) {
  if (!covered) { cb(); return () => {}; }
  waiting.add(cb);
  return () => { waiting.delete(cb); };
}

export function markRevealed() {
  covered = false;
  waiting.forEach((cb) => cb());
  waiting.clear();
}
