/** Brand loading identity: the arch draws itself, the crest rises into it, scent mist drifts above. */
export default function LoaderMark() {
  return (
    <div aria-hidden="true" className="flex flex-col items-center">
      <div className="relative grid h-56 w-44 place-items-center">
        <span className="kx-ld-glow absolute inset-6 rounded-full bg-gold blur-3xl" />
        {[-28, 0, 24].map((x, i) => (
          <span key={x} className="kx-ld-mist absolute top-6 h-2 w-2 rounded-full bg-ivory/70 blur-[2px]" style={{ marginLeft: x, animationDelay: `${i * 0.55}s` }} />
        ))}
        <svg viewBox="0 0 176 224" className="absolute inset-0 h-full w-full text-ivory/60" fill="none" stroke="currentColor">
          <path className="kx-ld-arch" pathLength={100} d="M8 223V88a80 80 0 0 1 160 0v135" />
          <path className="kx-ld-arch" pathLength={100} style={{ animationDelay: '0.2s' }} d="M20 223V90a68 68 0 0 1 136 0v133" />
        </svg>
        <img src="/image.svg" alt="" className="kx-ld-logo relative mt-10 w-32" />
      </div>
      <p className="mt-5 flex font-brand text-3xl text-ivory">
        {'Kalmat'.split('').map((c, i) => (
          <span key={i} className="kx-ld-letter" style={{ animationDelay: `${0.45 + i * 0.07}s` }}>{c}</span>
        ))}
      </p>
      <p className="kx-ld-letter mt-1 text-[10px] uppercase tracking-[0.5em] text-ivory/70" style={{ animationDelay: '1s' }}>Fragrance</p>
      <span className="mt-6 block h-px w-40 overflow-hidden bg-ivory/15">
        <span className="kx-loader-line block h-full w-full bg-ivory" />
      </span>
    </div>
  );
}
