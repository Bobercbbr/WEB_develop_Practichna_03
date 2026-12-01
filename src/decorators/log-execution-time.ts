/**
 * Фабрика декоратора методу: замірює час виконання через PropertyDescriptor
 * і повертає результат оригінального методу без змін.
 */
export function LogExecutionTime() {
  return function (
    _target: object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ): PropertyDescriptor {
    const originalMethod = descriptor.value as (
      this: unknown,
      ...args: unknown[]
    ) => unknown;

    descriptor.value = function (
      this: unknown,
      ...args: unknown[]
    ): unknown {
      const start = performance.now();
      const result = originalMethod.apply(this, args);
      const duration = (performance.now() - start).toFixed(2);

      console.log(
        `[BENCHMARK] Метод ${String(propertyKey)} виконано за ${duration} ms.`,
      );

      return result;
    };

    return descriptor;
  };
}
