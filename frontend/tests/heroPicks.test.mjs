import test from "node:test";
import assert from "node:assert";
import { pickHeroProducts } from "../src/lib/heroPicks.ts";

const product = (id, cat, photo = true) => ({ id, category: { id: cat }, primary_image: photo ? `/p${id}.webp` : null });

test("covers every category before repeating one", () => {
  const list = [product(1, 1), product(2, 1), product(3, 1), product(4, 2), product(5, 3)];
  const picks = pickHeroProducts(list, 3, () => 0.5);
  assert.deepEqual(new Set(picks.map((p) => p.category.id)), new Set([1, 2, 3]));
});

test("respects the limit and never repeats a product", () => {
  const list = Array.from({ length: 30 }, (_, i) => product(i, i % 4));
  const picks = pickHeroProducts(list, 14);
  assert.equal(picks.length, 14);
  assert.equal(new Set(picks.map((p) => p.id)).size, 14);
});

test("puts products with a photo ahead of those without", () => {
  const list = [product(1, 1, false), product(2, 1, true)];
  assert.deepEqual(pickHeroProducts(list, 1, () => 0).map((p) => p.id), [2]);
});

test("returns everything when there are fewer products than the limit", () => {
  assert.equal(pickHeroProducts([product(1, 1)], 14).length, 1);
  assert.equal(pickHeroProducts([], 14).length, 0);
});

test("leads with featured products in their given order", () => {
  const list = [product(1, 1), { ...product(2, 2), is_featured: true }, product(3, 3), { ...product(4, 2), is_featured: true }];
  const picks = pickHeroProducts(list, 3, () => 0.5);
  assert.deepEqual(picks.slice(0, 2).map((p) => p.id), [2, 4]);
  assert.equal(picks.length, 3);
});
