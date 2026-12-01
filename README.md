# Практична робота № 3. Узагальнення, декоратори та утиліти типів TypeScript

**Виконав:** Бартко Богдан Романович  
**Курс:** 4  
**Група:** КН 43  
**Дисципліна:** WEB-розробка  
**Рік:** 2026

## Мета роботи

- Опанувати узагальнення (generics), утилітарні типи та метапрограмування на основі декораторів TypeScript.
- Спроєктувати типізований патерн Generic Repository і універсальну обгортку відповіді `ApiResponse<T>`.
- Навчитися будувати DTO через `Partial<T>`, `Required<T>`, `Pick<T, K>`, `Omit<T, K>` та `Record<K, V>`.
- Створити власні декоратори класу й методу з використанням `PropertyDescriptor`, увімкнути метадані компілятора та зібрати модулі через barrel files.

## Варіант

Варіант 1 - електроніка та гаджети. Модельована сутність `GadgetEntity` має назву, ціну, гарантійний термін у місяцях і кортеж характеристик `[cpu: string, ramGb: number]`. Додатково сутність отримує системні поля `id`, `createdAt`, `updatedAt` та статус життєвого циклу.

## Середовище виконання

| Компонент | Версія |
|---|---|
| Операційна система | Windows 10 Pro 22H2 (10.0.19045) |
| Node.js | 22.23.4 |
| npm | 12.2.3 |
| TypeScript | 7.0.2 |
| tsx | 4.23.15 |
| Visual Studio Code | 1.148.0 |
| Git | 2.56.1 |

## Структура проєкту

```text
ts-generic-service/
├── src/
│   ├── types/
│   │   ├── base-entity.ts        # BaseEntity, SystemFields
│   │   ├── entity-status.ts      # enum EntityStatus
│   │   ├── api-response.ts       # ApiResponse<TData>
│   │   ├── dto.ts                # CreateDto, UpdateDto, EntitySummary, EntityAnalytics
│   │   ├── gadget.ts             # GadgetEntity, DeviceSpecs
│   │   └── index.ts              # barrel file
│   ├── repositories/
│   │   ├── repository.interface.ts
│   │   ├── in-memory.repository.ts
│   │   ├── gadget.repository.ts
│   │   └── index.ts
│   ├── decorators/
│   │   ├── log-execution-time.ts
│   │   ├── frozen-entity.ts
│   │   └── index.ts
│   ├── domain/
│   │   ├── gadget.entity.ts      # клас Gadget з @FrozenEntity()
│   │   └── index.ts
│   ├── services/
│   │   ├── status-analytics.ts
│   │   ├── entity-summary.ts
│   │   └── index.ts
│   └── index.ts                  # демонстраційний сценарій
├── screenshots/
├── package.json
├── tsconfig.json
└── README.md
```

## Хід виконання

### Рівень 1. Generic-інтерфейси та Generic In-Memory Repository

#### 1.1. Ініціалізація проєкту

Проєкт створено командами:

```bash
npm init -y
npm install -D typescript tsx @types/node
```

У `tsconfig.json` увімкнено суворий режим, перевірку індексованого доступу та підтримку експериментальних декораторів:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "noEmit": true
  },
  "include": ["src/**/*.ts"]
}
```

Прапорці `experimentalDecorators` і `emitDecoratorMetadata` відкривають класичний синтаксис декораторів, який використовує NestJS. `strict` разом із `noUncheckedIndexedAccess` не дає звертатися до можливо відсутніх значень.

#### 1.2. Базові generic-типи

Спільний контракт сутності містить первинний ключ і часові мітки:

```ts
export interface BaseEntity {
  readonly id: string;
  readonly createdAt: Date;
  updatedAt: Date;
}

export type SystemFields = Pick<BaseEntity, "id" | "createdAt" | "updatedAt">;
```

Стандартизована відповідь API працює з будь-яким корисним навантаженням:

```ts
export interface ApiResponse<TData> {
  success: boolean;
  data: TData;
  timestamp: Date;
  meta?: Record<string, unknown>;
}
```

Контракт репозиторію обмежує параметр типу через `extends BaseEntity`, тому всередині методів гарантовано доступні `id` та часові поля:

```ts
export interface IRepository<T extends BaseEntity> {
  create(dto: CreateDto<T>): T;
  findById(id: string): T | null;
  findAll(): T[];
  update(id: string, patch: UpdateDto<T>): T | null;
  deleteById(id: string): boolean;
}
```

На першому рівні `create` приймав готову сутність `T`. Після появи `CreateDto` сигнатуру звужено до `CreateDto<T>`: ідентифікатор і часові мітки формує репозиторій, а не клієнт. Це прибирає можливість передати підроблений `id` або неузгоджений `createdAt`. Метод `update` додається на другому рівні разом із `UpdateDto`.

#### 1.3. Універсальне сховище в пам'яті

Внутрішнє зберігання побудовано на `Map<string, T>`, що дає доступ за ключем за O(1) і зберігає порядок вставлення:

```ts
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

  protected buildEntity(dto: CreateDto<T>, system: SystemFields): T {
    if (this.factory !== undefined) {
      return this.factory(dto, system);
    }
    return { ...dto, ...system } as T;
  }
}
```

Необов'язкова фабрика дозволяє предметному репозиторію створювати саме екземпляри `Gadget`, а не безликі об'єкти. Без фабрики працює універсальний варіант, який підходить для будь-якої сутності.

![Клас InMemoryRepository із Map та методом create](screenshots/01-code-repository.png)

На скріншоті видно оголошення generic-класу, `Map<string, T>`, формування системних полів і методи `create`, `findById`, `findAll`. Панель стану показує 0 помилок.

### Рівень 2. Трансформація типів (Utility Types) та DTO

#### 2.1. Статуси сутності

Статуси описано строковим переліком, тому в коді немає «магічних» рядків:

```ts
export enum EntityStatus {
  Active = "ACTIVE",
  Archived = "ARCHIVED",
  Draft = "DRAFT",
}
```

Модель варіанта розширює базовий контракт полем `status`:

```ts
export type DeviceSpecs = readonly [cpu: string, ramGb: number];

export interface GadgetEntity extends BaseEntity {
  title: string;
  price: number;
  warrantyMonths: number;
  specs: DeviceSpecs;
  status: EntityStatus;
}
```

#### 2.2. DTO через утилітарні типи

```ts
export type CreateDto<T> = Omit<T, "id" | "createdAt" | "updatedAt">;
export type UpdateDto<T> = Partial<CreateDto<T>>;
export type EntitySummary<T extends { id: string; title: string; price: number }> =
  Pick<T, "id" | "title" | "price">;
export type EntityAnalytics<T extends BaseEntity> = Record<EntityStatus, number> & {
  readonly entity?: T;
};
```

`Omit` прибирає системні поля, які заповнює сховище. `Partial` робить усі поля необов'язковими, тому PATCH-запит може містити лише змінену ціну або статус. `Pick` залишає три поля для легкого списку. `EntityAnalytics<T>` тримає рівно три обов'язкові ключі статусів; параметр `T` прив'язує словник до типу сутності, а необов'язкове поле `entity` у відповідь не потрапляє.

![Створення сутностей через CreateDto у демонстраційному сценарії](screenshots/03-code-index.png)

На скріншоті видно масив `CreateDto<GadgetEntity>` з трьома товарами. Кожен об'єкт містить лише бізнес-поля, без `id`, `createdAt` та `updatedAt`.

#### 2.3. Часткове оновлення

Метод `update` зберігає первинний ключ і дату створення, а `updatedAt` завжди отримує нове значення:

```ts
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
```

Під час демонстрації ціну змінено з 45 000 на 42 999 грн. Перевірка `withNewPrice.id === first.id` повернула `true`, тому ідентифікатор залишився незмінним. Другий виклик `update` перевів планшет зі статусу `DRAFT` у `ARCHIVED`.

### Рівень 3. Метапрограмування та архітектурна модульність

#### 3.1. Декоратор методу `@LogExecutionTime()`

Фабрика декоратора зберігає оригінальний метод, підміняє `descriptor.value` обгорткою та повертає результат без змін:

```ts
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

    descriptor.value = function (this: unknown, ...args: unknown[]): unknown {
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
```

`originalMethod.apply(this, args)` зберігає контекст і аргументи виклику. Час вимірюється через `performance.now()`, результат повертається далі без змін.

![Декоратор LogExecutionTime із PropertyDescriptor](screenshots/02-code-decorators.png)

#### 3.2. Декоратор класу `@FrozenEntity()`

```ts
type Constructor = new (...args: never[]) => object;

export function FrozenEntity() {
  return function <T extends Constructor>(constructor: T): void {
    Object.freeze(constructor);
    Object.freeze(constructor.prototype);
  };
}
```

Клас `Gadget` застосовує декоратор і перевіряє дані до створення екземпляра: назва не коротша за два символи, ціна додатна, гарантія - ціле невід'ємне число, процесор непорожній, обсяг пам'яті додатний.

```ts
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
    // заповнення полів і валідація
  }
}
```

Під час запуску `Object.isFrozen(Gadget)` і `Object.isFrozen(Gadget.prototype)` повернули `true`. Спроба додати метод `clone` до прототипу завершилася помилкою `TypeError: Cannot add property clone, object is not extensible`.

#### 3.3. Предметний репозиторій із бенчмарком

`GadgetRepository` успадковує generic-логіку та позначає ключові операції декоратором:

```ts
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
```

#### 3.4. Barrel files

Кожен каталог має власний `index.ts`, який реекспортує публічні компоненти:

```ts
// src/types/index.ts
export * from "./base-entity.js";
export * from "./entity-status.js";
export * from "./api-response.js";
export * from "./dto.js";
export * from "./gadget.js";

// src/repositories/index.ts
export * from "./repository.interface.js";
export * from "./in-memory.repository.js";
export * from "./gadget.repository.js";
```

Завдяки цьому точка входу імпортує компоненти з одного шляху:

```ts
import { GadgetRepository } from "./repositories/index.js";
import { buildStatusAnalytics, toEntitySummary } from "./services/index.js";
```

Barrel files приховують внутрішню структуру каталогу. Під час масштабування достатньо додати файл і один рядок експорту, а клієнтський код не залежить від глибини вкладеності.

#### 3.5. Інтеграційна демонстрація

Сценарій у `src/index.ts` створює три сутності через DTO, змінює ціну, архівує планшет, будує статистику, загортає результат у `ApiResponse<GadgetEntity>`, перевіряє заморожений клас і видаляє одну сутність:

```ts
const analytics = buildStatusAnalytics(allGadgets);
console.log(JSON.stringify(analytics, null, 2));

const response = buildApiResponse(withNewPrice, allGadgets.length);
console.log(JSON.stringify(response, null, 2));
```

Запуск виконується командою `npm start`. Отримано такий вивід:

```text
=== ІНІЦІАЛІЗАЦІЯ GENERIC SERVICE LAYER ===
[BENCHMARK] Метод create виконано за 0.49 ms.
- Створено сутність ID: 4fad-591e | Статус: ACTIVE | Назва: Ноутбук Pro 16
[BENCHMARK] Метод create виконано за 0.02 ms.
- Створено сутність ID: 9524-e5a1 | Статус: ACTIVE | Назва: Міні-ПК NUC 13 Pro
[BENCHMARK] Метод create виконано за 0.02 ms.
- Створено сутність ID: aa0b-b388 | Статус: DRAFT | Назва: Планшет Air 11
[BENCHMARK] Метод update виконано за 0.09 ms.
- Оновлено сутність ID: 4fad-591e | Актуалізовано ціну та updatedAt.
  Ціна: 45 000 грн -> 42 999 грн | id не змінився: true
[BENCHMARK] Метод update виконано за 0.10 ms.
- Оновлено статус ID: aa0b-b388 | DRAFT -> ARCHIVED
[BENCHMARK] Метод findAll виконано за 0.07 ms.
Отримано сутностей у репозиторії: 3

=== ЛЕГКОВАГОВІ ВИТЯГИ (PICK) ===
┌─────────┬─────────────┬──────────────────────┬──────────────┐
│ (index) │ id          │ title                │ price        │
├─────────┼─────────────┼──────────────────────┼──────────────┤
│ 0       │ '4fad-591e' │ 'Ноутбук Pro 16'     │ '42 999 грн' │
│ 1       │ '9524-e5a1' │ 'Міні-ПК NUC 13 Pro' │ '21 500 грн' │
│ 2       │ 'aa0b-b388' │ 'Планшет Air 11'     │ '18 900 грн' │
└─────────┴─────────────┴──────────────────────┴──────────────┘

=== СТАТИСТИКА СТАТУСІВ (RECORD) ===
{
  "ACTIVE": 2,
  "ARCHIVED": 1,
  "DRAFT": 0
}

=== СТАНДАРТИЗОВАНА ВІДПОВІДЬ API (GENERIC API RESPONSE) ===
{
  "success": true,
  "data": {
    "id": "4fad591e-dd54-421a-aa00-85c0d8e3e077",
    "createdAt": "2026-12-01T07:34:15.045Z",
    "updatedAt": "2026-12-01T07:34:15.046Z",
    "title": "Ноутбук Pro 16",
    "price": 42999,
    "warrantyMonths": 24,
    "specs": [
      "Apple M3 Max",
      36
    ],
    "status": "ACTIVE"
  },
  "timestamp": "2026-12-01T07:34:15.065Z",
  "meta": {
    "totalCount": 3,
    "version": "1.0.0",
    "entity": "GadgetEntity"
  }
}

=== ЗАХИСТ КЛАСУ ВІД РОЗШИРЕННЯ (FROZEN ENTITY) ===
Object.isFrozen(Gadget): true
Object.isFrozen(Gadget.prototype): true
Розширення прототипу заблоковано: TypeError: Cannot add property clone, object is not extensible

=== ВИДАЛЕННЯ ТА ПЕРЕВІРКА ВІДСУТНОСТІ ===
Видалено сутність ID: aa0b-b388 -> true
Пошук після видалення: null
[BENCHMARK] Метод findAll виконано за 0.01 ms.
Залишилось сутностей: 2

=== СЕРВІСНИЙ ШАР ГОТОВИЙ ===
```

![Початок сценарію: створення, оновлення ціни та статусу, статистика](screenshots/05-run-output-top.png)

![Продовження: відповідь ApiResponse, заморожений клас і видалення](screenshots/06-run-output-bottom.png)

Сценарій закриває всі три рівні: три створені сутності, два часткові оновлення, три ключі статистики, generic-відповідь із метаданими, перевірку незмінності прототипу та повний цикл видалення. Для кожної операції декоратор виводить реальний час виконання.

### Перевірка збірки та відсутності помилок

Перевірка типів запускається командою:

```bash
npm run build --silent
```

Компілятор завершився без повідомлень, код виходу 0:

![Успішна перевірка типів із кодом виходу 0](screenshots/04-build-clean.png)

Панель Problems у Visual Studio Code також порожня:

![Панель Problems: жодної проблеми в робочій області](screenshots/07-problems-clean.png)

## Інструкція запуску

Потрібен Node.js 18 або новіший. Перевірено на Node.js 22.23.4.

```bash
git clone https://github.com/Bobercbbr/WEB_develop_Practichna_03.git
cd WEB_develop_Practichna_03
npm ci
npm run build
npm start
```

`npm run build` виконує `tsc --noEmit` і не створює проміжних файлів. `npm start` запускає демонстраційний сценарій через `tsx`.

## Висновки

Generic-репозиторій прибрав дублювання операцій доступу до даних. Один клас `InMemoryRepository<T extends BaseEntity>` працює з будь-якою сутністю, а обмеження `extends` гарантує наявність первинного ключа та часових міток. Фабрика сутностей додала предметному репозиторію можливість створювати саме екземпляри `Gadget` з валідацією полів.

Утилітарні типи дали змогу описати три різні контракти з однієї моделі. `Omit` сформував DTO створення без системних полів, `Partial` - DTO часткового оновлення, `Pick` - легкий список, а `Record<EntityStatus, number>` - словник статистики з трьома обов'язковими ключами. Завдяки цьому клієнт не може передати зайве поле або забути статус.

Декоратори перетворили службову логіку на повторно використовувані анотації. `@LogExecutionTime()` перехопив методи через `PropertyDescriptor` і показав реальні мілісекунди, не змінюючи результат. `@FrozenEntity()` заморозив конструктор і прототип, тому спроба додати метод під час виконання завершилася помилкою.

Barrel files зібрали публічний API каталогів в одному місці. Суворий `tsconfig.json`, чиста збірка `tsc --noEmit` і порожня панель Problems підтвердили відсутність помилок типів.
