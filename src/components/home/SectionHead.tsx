import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface Props {
  title: string;
  lead?: string;
  to?: string;
  linkLabel?: string;
  tone?: 'dark' | 'light';
}

export default function SectionHead({ title, lead, to, linkLabel, tone = 'dark' }: Props) {
  const light = tone === 'light';
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-2xl">
        <h2 data-title className={`kx-title ${light ? 'text-ivory' : 'text-charcoal'}`}>{title}</h2>
        {lead && <p data-lead className={`mt-4 max-w-md text-sm leading-relaxed ${light ? 'text-ivory/80' : 'text-ink-soft'}`}>{lead}</p>}
      </div>
      {to && (
        <Link to={to} className={`kx-arrow-link ${light ? '!text-ivory' : ''}`}>
          {linkLabel} <ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}
