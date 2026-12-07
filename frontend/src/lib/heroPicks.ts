type Pickable = { id: number; category?: { id: number } | null; primary_image?: unknown; is_featured?: boolean };

/**
 * A random hero line-up: featured products (the owner's best sellers) lead in their given order,
 * then the rest are shuffled and dealt one per category in turn so every family shows up before
 * any repeats. Products with a photo go first.
 */
export function pickHeroProducts<T extends Pickable>(products: T[], limit: number, random: () => number = Math.random): T[] {
  const featured = products.filter((p) => p.is_featured).slice(0, limit);
  const shuffled = products.filter((p) => !p.is_featured);
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const withPhoto = shuffled.filter((p) => p.primary_image);
  const ordered = [...withPhoto, ...shuffled.filter((p) => !p.primary_image)];

  const byCategory = new Map<number, T[]>();
  for (const p of ordered) {
    const key = p.category?.id ?? -1;
    byCategory.set(key, [...(byCategory.get(key) ?? []), p]);
  }
  const queues = [...byCategory.values()];
  const picks: T[] = [...featured];
  while (picks.length < limit && queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      const next = q.shift();
      if (next) picks.push(next);
      if (picks.length >= limit) break;
    }
  }
  return picks;
}
