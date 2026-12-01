/**
 * Спільний контракт для всіх сутностей, які зберігає репозиторій.
 * Системні поля формує саме сховище, а не клієнт.
 */
export interface BaseEntity {
  readonly id: string;
  readonly createdAt: Date;
  updatedAt: Date;
}

/** Системні поля, які репозиторій додає до DTO під час створення сутності. */
export type SystemFields = Pick<BaseEntity, "id" | "createdAt" | "updatedAt">;
