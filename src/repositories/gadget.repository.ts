import { Gadget } from "../domain/index.js";
import { LogExecutionTime } from "../decorators/index.js";
import type {
  CreateDto,
  GadgetEntity,
  UpdateDto,
} from "../types/index.js";
import { InMemoryRepository } from "./in-memory.repository.js";

/**
 * Предметний репозиторій варіанта 1. Успадковує всю generic-логіку,
 * але створює саме екземпляри Gadget і бенчмаркує ключові операції.
 */
export class GadgetRepository extends InMemoryRepository<GadgetEntity> {
  constructor() {
    super((dto, system) => new Gadget(dto, system));
  }

  @LogExecutionTime()
  override create(dto: CreateDto<GadgetEntity>): GadgetEntity {
    return super.create(dto);
  }

  @LogExecutionTime()
  override update(
    id: string,
    patch: UpdateDto<GadgetEntity>,
  ): GadgetEntity | null {
    return super.update(id, patch);
  }

  @LogExecutionTime()
  override findAll(): GadgetEntity[] {
    return super.findAll();
  }
}
