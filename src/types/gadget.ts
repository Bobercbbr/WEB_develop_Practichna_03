import type { BaseEntity } from "./base-entity.js";
import type { EntityStatus } from "./entity-status.js";

/** Кортеж характеристик гаджета: процесор та обсяг оперативної пам'яті. */
export type DeviceSpecs = readonly [cpu: string, ramGb: number];

/** Сутність варіанта 1 - електроніка та гаджети. */
export interface GadgetEntity extends BaseEntity {
  title: string;
  price: number;
  warrantyMonths: number;
  specs: DeviceSpecs;
  status: EntityStatus;
}
