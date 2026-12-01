import type {
  CreateDto,
  DeviceSpecs,
  GadgetEntity,
  SystemFields,
} from "../types/index.js";
import { FrozenEntity } from "../decorators/index.js";

function normalizeTitle(title: string): string {
  const cleaned = title.trim();
  if (cleaned.length < 2) {
    throw new Error("Назва гаджета має містити щонайменше 2 символи");
  }
  return cleaned;
}

function normalizePrice(price: number): number {
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`Некоректна ціна: ${price}`);
  }
  return Math.round(price * 100) / 100;
}

function normalizeWarranty(months: number): number {
  if (!Number.isInteger(months) || months < 0) {
    throw new Error(`Некоректний гарантійний термін: ${months}`);
  }
  return months;
}

function normalizeSpecs(specs: DeviceSpecs): DeviceSpecs {
  const [cpu, ramGb] = specs;

  if (cpu.trim().length === 0) {
    throw new Error("Процесор у характеристиках не може бути порожнім");
  }
  if (!Number.isInteger(ramGb) || ramGb <= 0) {
    throw new Error(`Некоректний обсяг пам'яті: ${ramGb}`);
  }

  return [cpu.trim(), ramGb];
}

/**
 * Сутність варіанта 1. Декоратор @FrozenEntity() заморожує конструктор
 * і прототип, тому під час виконання до класу не можна додати нові методи.
 */
@FrozenEntity()
export class Gadget implements GadgetEntity {
  readonly id: string;
  readonly createdAt: Date;
  updatedAt: Date;
  title: string;
  price: number;
  warrantyMonths: number;
  specs: DeviceSpecs;
  status: GadgetEntity["status"];

  constructor(dto: CreateDto<GadgetEntity>, system: SystemFields) {
    this.id = system.id;
    this.createdAt = system.createdAt;
    this.updatedAt = system.updatedAt;
    this.title = normalizeTitle(dto.title);
    this.price = normalizePrice(dto.price);
    this.warrantyMonths = normalizeWarranty(dto.warrantyMonths);
    this.specs = normalizeSpecs(dto.specs);
    this.status = dto.status;
  }
}
