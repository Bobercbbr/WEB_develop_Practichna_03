type Constructor = new (...args: never[]) => object;

/**
 * Класовий декоратор захисту від runtime tampering:
 * заморожує конструктор і прототип, тому нові методи додати неможливо.
 */
export function FrozenEntity() {
  return function <T extends Constructor>(constructor: T): void {
    Object.freeze(constructor);
    Object.freeze(constructor.prototype);
  };
}
