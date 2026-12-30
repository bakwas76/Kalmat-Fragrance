interface BrandMarkProps {
  className?: string;
  showWordmark?: boolean;
  tone?: 'dark' | 'light';
  size?: 'nav' | 'compact' | 'footer';
}

const SIZE_CLASSES: Record<NonNullable<BrandMarkProps['size']>, string> = {
  nav: 'h-[46px] sm:h-[60px]',
  compact: 'h-[48px] lg:h-[60px]',
  footer: 'h-[92px] sm:h-[112px]',
};

/**
 * Original artwork, untouched. The SVG canvas has wide empty margins, so the box
 * below only frames its visible area (86,105 to 1470,883 of 1536x1024).
 * It is gold, so it always sits on a wine surface.
 */
export default function BrandMark({ className = '', size = 'nav' }: BrandMarkProps) {
  return (
    <span className={`relative block aspect-[1384/778] max-w-full shrink-0 overflow-hidden ${SIZE_CLASSES[size]} ${className}`.trim()}>
      <img
        src="/image.svg"
        alt="Kalmat Fragrance"
        width={1536}
        height={1024}
        className="absolute left-[-6.21%] top-[-13.5%] w-[110.98%] max-w-none select-none"
        draggable={false}
      />
    </span>
  );
}
