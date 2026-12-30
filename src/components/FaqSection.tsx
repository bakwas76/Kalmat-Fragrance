import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { gsap, useMotion } from '@/lib/motion';

const FAQS = [
  {
    question: 'What makes Kalmat Fragrance perfumes different?',
    answer: 'Kalmat Fragrance handcrafts every perfume using rare oud, rose, and amber essences, composed in small batches for a richer, longer-lasting scent than mass-market fragrances.',
  },
  {
    question: 'How long does shipping take?',
    answer: 'Orders within Pakistan typically arrive within 3–5 business days. You will receive a tracking link via email once your order ships.',
  },
  {
    question: 'What is your return policy?',
    answer: 'We accept returns within 7 days of delivery for unopened, unused products. Please contact our concierge team to initiate a return.',
  },
  {
    question: 'How can I track my order?',
    answer: 'You can track your order anytime using our Track Order page with your order number and email address.',
  },
  {
    question: 'Are your fragrances suitable for sensitive skin?',
    answer: 'Our fragrances are crafted with premium ingredients. If you have known sensitivities or allergies, we recommend a patch test before full application.',
  },
  {
    question: 'What payment methods do you accept?',
    answer: 'We accept major debit/credit cards, bank transfer, and cash on delivery in select areas. All online payments are processed securely.',
  },
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
};

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const root = useRef<HTMLDivElement>(null);

  // Motion: questions file in from the right; answers expand in place.
  useMotion(root, () => {
    gsap.from('[data-q]', { x: 32, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'power2.out', scrollTrigger: { trigger: root.current, start: 'top 80%' } });
  });

  return (
    <div ref={root}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <h2 className="font-display text-4xl text-charcoal sm:text-5xl">Frequently asked questions</h2>

      <div className="mt-10 border-t border-gold/35">
        {FAQS.map((faq, i) => {
          const isOpen = openIndex === i;
          return (
            <div key={faq.question} data-q className="border-b border-gold/35">
              <h3 className="m-0 font-body">
                <button
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                  className="group flex min-h-[64px] w-full items-center justify-between gap-4 py-4 text-left font-body text-base font-medium text-charcoal"
                  aria-expanded={isOpen}
                >
                  {faq.question}
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold transition-all duration-300 ${isOpen ? 'rotate-45 bg-gold text-ivory' : 'text-gold group-hover:bg-gold/10'}`}>
                    <Plus size={16} />
                  </span>
                </button>
              </h3>
              {/* The answer stays in the DOM (grid-rows collapse) so crawlers can read it. */}
              <div className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden">
                  <p className="pb-5 pr-12 text-sm leading-relaxed text-ink-soft">{faq.answer}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
