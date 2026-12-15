import originalCars from './cars.json';

export interface SeedCar {
  slug: string;
  name: string;
  country: string;
}

export interface SeedExpense {
  carSlug: string;
  amount: number;
  category: string;
  date: string;
  description: string | null;
}

interface CarJsonRecord {
  id: string;
  name: string;
  country: string;
}

/** Машини з інших країн, щоб фільтр за країною мав сенс. */
const EXTRA_CARS: SeedCar[] = [
  { slug: 'bmw', name: 'BMW', country: 'Germany' },
  { slug: 'volkswagen', name: 'Volkswagen', country: 'Germany' },
  { slug: 'ford', name: 'Ford', country: 'USA' },
  { slug: 'skoda', name: 'Skoda', country: 'Czech Republic' },
];

/** Машини з оригінального cars.json (поле id стає slug) плюс додаткові. */
export const SEED_CARS: SeedCar[] = [
  ...(originalCars as CarJsonRecord[]).map(({ id, name, country }) => ({
    slug: id,
    name,
    country,
  })),
  ...EXTRA_CARS,
];

export const EXPENSE_CATEGORIES = [
  'Пальне',
  'ТО',
  'Ремонт',
  'Страхування',
  'Шини',
  'Мийка',
  'Парковка',
  'Штрафи',
] as const;

type Category = (typeof EXPENSE_CATEGORIES)[number];

interface CategoryProfile {
  /** Відносна частота появи категорії. */
  weight: number;
  /** Діапазон суми в гривнях. */
  min: number;
  max: number;
  /** Чи бувають копійки (пальне — так, ТО — ні). */
  kopecks: boolean;
  /** Фіксований перелік сум (штрафи за КУпАП). */
  fixed?: number[];
  descriptions: string[];
}

const PROFILES: Record<Category, CategoryProfile> = {
  Пальне: {
    weight: 30,
    min: 800,
    max: 2500,
    kopecks: true,
    descriptions: [
      'Повний бак',
      'Дозаправка',
      'А-95 на трасі',
      'Дизель',
      'Газ',
    ],
  },
  ТО: {
    weight: 8,
    min: 2500,
    max: 9000,
    kopecks: false,
    descriptions: [
      'Планове ТО',
      'Заміна масла і фільтрів',
      'Діагностика ходової',
    ],
  },
  Ремонт: {
    weight: 8,
    min: 1500,
    max: 25000,
    kopecks: false,
    descriptions: [
      'Заміна гальмівних колодок',
      'Ремонт підвіски',
      'Заміна акумулятора',
      'Ремонт кондиціонера',
      'Заміна ременя ГРМ',
    ],
  },
  Страхування: {
    weight: 4,
    min: 3000,
    max: 9000,
    kopecks: false,
    descriptions: ['Поліс ОСЦПВ', 'КАСКО, частковий платіж', 'Зелена карта'],
  },
  Шини: {
    weight: 5,
    min: 4000,
    max: 16000,
    kopecks: false,
    descriptions: ['Зимова гума', 'Літня гума', 'Шиномонтаж і балансування'],
  },
  Мийка: {
    weight: 14,
    min: 150,
    max: 600,
    kopecks: false,
    descriptions: ['Мийка кузова', 'Комплексна мийка', 'Хімчистка салону'],
  },
  Парковка: {
    weight: 12,
    min: 50,
    max: 400,
    kopecks: false,
    descriptions: [
      'Парковка в центрі',
      'Паркінг ТРЦ',
      'Паркування в аеропорту',
    ],
  },
  Штрафи: {
    weight: 4,
    min: 255,
    max: 3400,
    kopecks: false,
    fixed: [255, 340, 510, 850, 1700, 3400],
    descriptions: [
      'Перевищення швидкості',
      'Неправильне паркування',
      'Штраф з камери',
    ],
  },
};

export const SEED_EXPENSES_COUNT = 100;
const SEED = 20261115;
const DAYS_BACK = 365;
const NULL_DESCRIPTION_CHANCE = 0.2;

/** Детермінований генератор псевдовипадкових чисел (mulberry32). */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function pickCategory(rng: () => number): Category {
  const total = EXPENSE_CATEGORIES.reduce((s, c) => s + PROFILES[c].weight, 0);
  let roll = rng() * total;
  for (const category of EXPENSE_CATEGORIES) {
    roll -= PROFILES[category].weight;
    if (roll < 0) {
      return category;
    }
  }
  return EXPENSE_CATEGORIES[0];
}

function generateAmount(rng: () => number, profile: CategoryProfile): number {
  if (profile.fixed) {
    return pick(rng, profile.fixed);
  }
  // Працюємо в копійках, щоб уникнути похибок float.
  const minCents = profile.min * 100;
  const maxCents = profile.max * 100;
  const cents = minCents + Math.floor(rng() * (maxCents - minCents + 1));
  const rounded = profile.kopecks ? cents : Math.round(cents / 1000) * 1000;
  return Math.min(Math.max(rounded, minCents), maxCents) / 100;
}

function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysAgo(today: Date, days: number): string {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  date.setDate(date.getDate() - days);
  return isoDate(date);
}

/**
 * Генерує витрати за останні 12 місяців відносно `today`.
 * Послідовність залежить лише від фіксованого seed, тому машини, суми,
 * категорії, описи й відступи дат однакові при кожному запуску.
 */
export function generateSeedExpenses(
  today: Date = new Date(),
  cars: SeedCar[] = SEED_CARS,
): SeedExpense[] {
  const rng = createRng(SEED);
  const expenses: SeedExpense[] = [];

  for (let i = 0; i < SEED_EXPENSES_COUNT; i++) {
    const car = pick(rng, cars);
    const category = pickCategory(rng);
    const profile = PROFILES[category];
    const amount = generateAmount(rng, profile);
    const date = daysAgo(today, Math.floor(rng() * DAYS_BACK));
    const description =
      rng() < NULL_DESCRIPTION_CHANCE ? null : pick(rng, profile.descriptions);

    expenses.push({ carSlug: car.slug, amount, category, date, description });
  }

  return expenses;
}
