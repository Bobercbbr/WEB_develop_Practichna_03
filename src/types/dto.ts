import type { BaseEntity } from "./base-entity.js";
import type { EntityStatus } from "./entity-status.js";

/**
 * DTO створення сутності: системні поля id, createdAt та updatedAt
 * виключаються, бо їх формує репозиторій.
 */
export type CreateDto<T> = Omit<T, "id" | "createdAt" | "updatedAt">;

/** DTO часткового оновлення: клієнт передає лише змінені поля (PATCH). */
export type UpdateDto<T> = Partial<CreateDto<T>>;

/** Легковаговий витяг сутності для списків і прев'ю. */
export type EntitySummary<
  T extends { id: string; title: string; price: number },
> = Pick<T, "id" | "title" | "price">;

/**
 * Словник-лічильник кількості сутностей за кожним статусом.
 * Параметр T фіксує, до якої сутності належить статистика; поле entity
 * необов'язкове й у серіалізовану відповідь не потрапляє.
 */
export type EntityAnalytics<T extends BaseEntity> = Record<EntityStatus, number> & {
  readonly entity?: T;
};
