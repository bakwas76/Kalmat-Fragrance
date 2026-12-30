import type { Product } from '@/types';

/** What a product card shows: the default variant's price, every size, and whether anything is left. */
export function productSummary(product: Product) {
  const variants = product.variants ?? [];
  const def = variants.find((v) => v.is_default);
  return {
    price: def?.price ?? product.price,
    compareAt: def?.compare_at_price ?? product.compare_at_price,
    sizes: variants.length > 1
      ? [...variants].sort((a, b) => a.sort_order - b.sort_order).map((v) => `${v.volume_ml}ml`).join(' / ')
      : `${product.volume_ml}ml`,
    soldOut: variants.length > 0
      ? variants.every((v) => Number(v.stock) <= 0)
      : Number(product.stock) <= 0,
  };
}
