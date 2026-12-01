import type { EntitySummary } from "../types/index.js";

/** Звужує сутність до полів id, title та price для списків і прев'ю. */
export function toEntitySummary<
  T extends { id: string; title: string; price: number },
>(entity: T): EntitySummary<T> {
  return {
    id: entity.id,
    title: entity.title,
    price: entity.price,
  };
}
