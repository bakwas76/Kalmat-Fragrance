import { motion, useReducedMotion } from 'framer-motion';
import { ShoppingBag, type LucideIcon } from 'lucide-react';

interface EmptyGraphicProps {
  className?: string;
  icon?: LucideIcon;
}

/** Empty state mark: the section's own icon inside the brand arch. */
export default function EmptyGraphic({ className = '', icon: Icon = ShoppingBag }: EmptyGraphicProps) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className={`grid h-32 w-28 place-items-center rounded-t-full border border-gold/30 p-2 ${className}`}>
      <div className="grid h-full w-full place-items-center rounded-t-full bg-gold/10 pt-3 text-gold">
        <motion.span animate={reduce ? undefined : { y: [0, -6, 0], rotate: [0, -4, 4, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}>
          <Icon size={36} strokeWidth={1.3} />
        </motion.span>
      </div>
    </div>
  );
}
