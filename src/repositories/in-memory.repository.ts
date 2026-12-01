import { randomUUID } from "node:crypto";

import type {
  BaseEntity,
  CreateDto,
  SystemFields,
  UpdateDto,
} from "../types/index.js";
import type { IRepository } from "./repository.interface.js";

/**
 * Фабрика перетворює DTO та системні поля на повноцінний екземпляр сутності.
 * Завдяки їй generic-репозиторій не знає конкретного класу предметної області.
 */
export type EntityFactory<T extends BaseEntity> = (
  dto: CreateDto<T>,
  system: SystemFields,
) => T;

/**
 * Універсальне сховище в оперативній пам'яті.
 * Map зберігає порядок вставлення та дає доступ до сутності за O(1).
 */
export class InMemoryRepository<T extends BaseEntity>
  implements IRepository<T>
{
  protected readonly items = new Map<string, T>();

  constructor(private readonly factory?: EntityFactory<T>) {}

  create(dto: CreateDto<T>): T {
    const now = new Date();
    const system: SystemFields = {
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
    };

    const entity = this.buildEntity(dto, system);
    this.items.set(entity.id, entity);
    return entity;
  }

  findById(id: string): T | null {
    return this.items.get(id) ?? null;
  }

  findAll(): T[] {
    return [...this.items.values()];
  }

  update(id: string, patch: UpdateDto<T>): T | null {
    const current = this.items.get(id);
    if (current === undefined) {
      return null;
    }

    const merged = { ...current, ...patch } as CreateDto<T>;
    const updated = this.buildEntity(merged, {
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: new Date(),
    });

    this.items.set(id, updated);
    return updated;
  }

  deleteById(id: string): boolean {
    return this.items.delete(id);
  }

  protected buildEntity(dto: CreateDto<T>, system: SystemFields): T {
    if (this.factory !== undefined) {
      return this.factory(dto, system);
    }

    return { ...dto, ...system } as T;
  }
}
