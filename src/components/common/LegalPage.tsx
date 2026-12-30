import { useRef } from 'react';
import PageIntro from './PageIntro';
import { gsap, useMotion } from '../../lib/motion';
import { getLenis } from '../../lib/scroll';

interface Props {
  title: string;
  updated: string;
  intro: string;
  sections: { title: string; body: string }[];
  contactLead: string;
  email: string;
}

export default function LegalPage({ title, updated, intro, sections, contactLead, email }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useMotion(ref, (root) => {
    gsap.utils.toArray<HTMLElement>('[data-section]', root).forEach((el) => {
      gsap.from(el.querySelector('[data-line]'), {
        scaleX: 0,
        transformOrigin: 'left',
        duration: 0.9,
        ease: 'power3.inOut',
        scrollTrigger: { trigger: el, start: 'top 85%' },
      });
    });
  }, [sections]);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(el, { offset: -110 });
    else el.scrollIntoView();
    el.focus({ preventScroll: true });
  };

  return (
    <div ref={ref}>
      <PageIntro eyebrow="Legal" title={title} variant="rule">
        <p>Last updated: {updated}</p>
      </PageIntro>
      <div className="kx-container grid gap-12 pb-20 lg:grid-cols-[260px_1fr] lg:gap-20">
        <nav aria-label="On this page" className="hidden self-start lg:sticky lg:top-28 lg:block">
          <ol className="space-y-1 border-l border-line">
            {sections.map((s, i) => (
              <li key={s.title}>
                <button type="button" onClick={() => go(`s-${i}`)} className="block w-full py-1.5 pl-4 text-left text-xs text-ink-soft transition-colors hover:text-gold-deep">
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className="max-w-3xl space-y-12">
          <p className="text-base font-light leading-relaxed text-ink-soft">{intro}</p>
          {sections.map((s, i) => (
            <section key={s.title} id={`s-${i}`} data-section tabIndex={-1} className="scroll-mt-28 outline-none">
              <h2 className="font-display text-2xl text-charcoal">{s.title}</h2>
              <div data-line className="mt-3 h-px w-full bg-line" />
              <p className="mt-4 text-sm font-light leading-relaxed text-ink-soft">{s.body}</p>
            </section>
          ))}
          <div className="border-t border-line pt-8">
            <p className="text-sm font-light text-ink-soft">
              {contactLead} <a href={`mailto:${email}`} className="text-gold-deep underline underline-offset-4">{email}</a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
