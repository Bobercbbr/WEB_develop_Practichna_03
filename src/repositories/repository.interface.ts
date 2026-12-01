import type { BaseEntity, CreateDto, UpdateDto } from "../types/index.js";

/**
 * Єдиний контракт доступу до колекції сутностей.
 * T обмежений BaseEntity, тому id, createdAt та updatedAt гарантовано існують.
 */
export interface IRepository<T extends BaseEntity> {
  create(dto: CreateDto<T>): T;
  findById(id: string): T | null;
  findAll(): T[];
  update(id: string, patch: UpdateDto<T>): T | null;
  deleteById(id: string): boolean;
}
