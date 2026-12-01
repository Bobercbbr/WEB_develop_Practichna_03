import { Gadget } from "./domain/index.js";
import { GadgetRepository } from "./repositories/index.js";
import { buildStatusAnalytics, toEntitySummary } from "./services/index.js";
import { EntityStatus } from "./types/index.js";
import type {
  ApiResponse,
  CreateDto,
  EntitySummary,
  GadgetEntity,
  UpdateDto,
} from "./types/index.js";

function printSection(title: string): void {
  console.log(`\n=== ${title} ===`);
}

function shortenId(id: string): string {
  return `${id.slice(0, 4)}-${id.slice(4, 8)}`;
}

function formatUah(value: number): string {
  return `${value.toLocaleString("uk-UA")} грн`;
}

function buildApiResponse<T>(data: T, totalCount: number): ApiResponse<T> {
  return {
    success: true,
    data,
    timestamp: new Date(),
    meta: {
      totalCount,
      version: "1.0.0",
      entity: "GadgetEntity",
    },
  };
}

function main(): void {
  console.log("=== ІНІЦІАЛІЗАЦІЯ GENERIC SERVICE LAYER ===");

  const repository = new GadgetRepository();

  // Створення сутностей через DTO: id та часові мітки формує репозиторій.
  const gadgetDtos: CreateDto<GadgetEntity>[] = [
    {
      title: "Ноутбук Pro 16",
      price: 45000,
      warrantyMonths: 24,
      specs: ["Apple M3 Max", 36],
      status: EntityStatus.Active,
    },
    {
      title: "Міні-ПК NUC 13 Pro",
      price: 21500,
      warrantyMonths: 36,
      specs: ["Intel Core i7-1360P", 16],
      status: EntityStatus.Active,
    },
    {
      title: "Планшет Air 11",
      price: 18900,
      warrantyMonths: 12,
      specs: ["Apple M2", 8],
      status: EntityStatus.Draft,
    },
  ];

  const created: GadgetEntity[] = [];
  for (const dto of gadgetDtos) {
    const gadget = repository.create(dto);
    created.push(gadget);

    console.log(
      `- Створено сутність ID: ${shortenId(gadget.id)} | Статус: ${gadget.status} | Назва: ${gadget.title}`,
    );
  }

  const [first, , third] = created;
  if (first === undefined || third === undefined) {
    throw new Error("Не вдалося створити демонстраційний набір сутностей");
  }

  // Часткове оновлення через UpdateDto: змінюється лише ціна.
  const pricePatch: UpdateDto<GadgetEntity> = { price: 42999 };
  const withNewPrice = repository.update(first.id, pricePatch);
  if (withNewPrice === null) {
    throw new Error(`Сутність ${first.id} не знайдена`);
  }

  console.log(
    `- Оновлено сутність ID: ${shortenId(withNewPrice.id)} | Актуалізовано ціну та updatedAt.`,
  );
  console.log(
    `  Ціна: ${formatUah(first.price)} -> ${formatUah(withNewPrice.price)} | id не змінився: ${withNewPrice.id === first.id}`,
  );

  // Зміна життєвого циклу тим самим методом update.
  const archived = repository.update(third.id, { status: EntityStatus.Archived });
  if (archived === null) {
    throw new Error(`Сутність ${third.id} не знайдена`);
  }

  console.log(
    `- Оновлено статус ID: ${shortenId(archived.id)} | ${EntityStatus.Draft} -> ${archived.status}`,
  );

  const allGadgets = repository.findAll();
  console.log(`Отримано сутностей у репозиторії: ${allGadgets.length}`);

  // Pick: легковагові витяги для списку.
  printSection("ЛЕГКОВАГОВІ ВИТЯГИ (PICK)");
  const summaries: EntitySummary<GadgetEntity>[] = allGadgets.map(
    toEntitySummary,
  );
  console.table(
    summaries.map((summary) => ({
      id: shortenId(summary.id),
      title: summary.title,
      price: formatUah(summary.price),
    })),
  );

  // Record<EntityStatus, number>: статистика за статусами.
  printSection("СТАТИСТИКА СТАТУСІВ (RECORD)");
  const analytics = buildStatusAnalytics(allGadgets);
  console.log(JSON.stringify(analytics, null, 2));

  // Стандартизована відповідь API з generic-обгорткою.
  printSection("СТАНДАРТИЗОВАНА ВІДПОВІДЬ API (GENERIC API RESPONSE)");
  const response = buildApiResponse(withNewPrice, allGadgets.length);
  console.log(JSON.stringify(response, null, 2));

  // Класовий декоратор @FrozenEntity(): прототип заморожений.
  printSection("ЗАХИСТ КЛАСУ ВІД РОЗШИРЕННЯ (FROZEN ENTITY)");
  console.log(`Object.isFrozen(Gadget): ${Object.isFrozen(Gadget)}`);
  console.log(
    `Object.isFrozen(Gadget.prototype): ${Object.isFrozen(Gadget.prototype)}`,
  );

  try {
    (Gadget.prototype as unknown as Record<string, unknown>).clone = () => "clone";
    console.log("Розширення прототипу відбулося - захист не працює");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.log(`Розширення прототипу заблоковано: TypeError: ${message}`);
  }

  // Повний життєвий цикл: видалення та перевірка відсутності.
  printSection("ВИДАЛЕННЯ ТА ПЕРЕВІРКА ВІДСУТНОСТІ");
  const deleted = repository.deleteById(third.id);
  const afterDelete = repository.findById(third.id);
  console.log(`Видалено сутність ID: ${shortenId(third.id)} -> ${deleted}`);
  console.log(
    `Пошук після видалення: ${afterDelete === null ? "null" : "сутність знайдено"}`,
  );
  console.log(`Залишилось сутностей: ${repository.findAll().length}`);

  console.log("\n=== СЕРВІСНИЙ ШАР ГОТОВИЙ ===");
}

main();
