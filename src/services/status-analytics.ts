import { EntityStatus } from "../types/index.js";
import type { BaseEntity, EntityAnalytics } from "../types/index.js";

/**
 * Підраховує кількість сутностей за кожним статусом.
 * EntityAnalytics<T> - це Record<EntityStatus, number>, тому всі три ключі
 * обов'язкові, а довільні рядки компілятор не пропустить.
 */
export function buildStatusAnalytics<
  T extends BaseEntity & { status: EntityStatus },
>(items: readonly T[]): EntityAnalytics<T> {
  const analytics: EntityAnalytics<T> = {
    [EntityStatus.Active]: 0,
    [EntityStatus.Archived]: 0,
    [EntityStatus.Draft]: 0,
  };

  for (const item of items) {
    analytics[item.status] += 1;
  }

  return analytics;
}
