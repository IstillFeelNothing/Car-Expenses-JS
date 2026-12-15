import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { SEED_CARS, SEED_EXPENSES_COUNT } from '../src/seed/seed-data';
import { createTestApp } from './utils/create-test-app';
import { ErrorBody, ExpenseItem, ExpenseList, sumCents } from './utils/types';

describe('/api/expenses (e2e)', () => {
  let app: INestApplication;
  /** Усі витрати з БД (їх рівно 100, тож вони вміщаються в одну сторінку). */
  let all: ExpenseItem[];
  let countryBySlug: Map<string, string>;

  const list = async (query: Record<string, string | number> = {}) => {
    const res = await request(app.getHttpServer())
      .get('/api/expenses')
      .query(query)
      .expect(200);
    return res.body as ExpenseList;
  };

  /** Усі записи за фільтром (limit=100 вміщує весь сід). */
  const listAll = (query: Record<string, string | number> = {}) =>
    list({ ...query, limit: 100 });

  const expectBadRequest = async (query: Record<string, string | number>) => {
    const res = await request(app.getHttpServer())
      .get('/api/expenses')
      .query(query)
      .expect(400);
    const body = res.body as ErrorBody;
    expect(body.statusCode).toBe(400);
    expect(body.error).toBe('Bad Request');
    expect(typeof body.message).toBe('string');
    return body;
  };

  /** Перевіряє, що фільтр дав рівно ті записи, які задовольняють умову. */
  const expectFiltered = async (
    query: Record<string, string | number>,
    predicate: (item: ExpenseItem) => boolean,
  ) => {
    const expected = all.filter(predicate);
    const body = await listAll(query);

    expect(expected.length).toBeGreaterThan(0);
    expect(expected.length).toBeLessThan(all.length);
    expect(body.total).toBe(expected.length);
    expect(body.items.map((i) => i.id).sort((a, b) => a - b)).toEqual(
      expected.map((i) => i.id).sort((a, b) => a - b),
    );
    expect(Math.round(body.totalAmount * 100)).toBe(sumCents(expected));
    return body;
  };

  beforeAll(async () => {
    app = await createTestApp();
    all = (await listAll()).items;
    countryBySlug = new Map(SEED_CARS.map((c) => [c.slug, c.country]));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('без фільтрів', () => {
    it('повертає пагіновану відповідь з типовими page і limit', async () => {
      const body = await list();

      expect(body.page).toBe(1);
      expect(body.limit).toBe(20);
      expect(body.total).toBe(SEED_EXPENSES_COUNT);
      expect(body.items).toHaveLength(20);
      expect(body.items[0]).toEqual({
        id: expect.any(Number),
        amount: expect.any(Number),
        category: expect.any(String),
        date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        description:
          body.items[0].description === null ? null : expect.any(String),
        car: { slug: expect.any(String), name: expect.any(String) },
      });
    });

    it('сортує за date DESC, потім id DESC', () => {
      for (let i = 1; i < all.length; i++) {
        const prev = all[i - 1];
        const cur = all[i];
        expect(
          prev.date > cur.date || (prev.date === cur.date && prev.id > cur.id),
        ).toBe(true);
      }
    });

    it('сторінки не перетинаються і разом дають усі записи', async () => {
      const ids: number[] = [];
      for (let page = 1; page <= 5; page++) {
        const body = await list({ page, limit: 20 });
        expect(body.page).toBe(page);
        ids.push(...body.items.map((i) => i.id));
      }
      expect(new Set(ids).size).toBe(SEED_EXPENSES_COUNT);
      expect(ids).toEqual(all.map((i) => i.id));
    });

    it('сторінка за межами даних порожня, але з тими самими підсумками', async () => {
      const body = await list({ page: 99 });
      expect(body.items).toEqual([]);
      expect(body.total).toBe(SEED_EXPENSES_COUNT);
    });

    it('суми мають не більше двох знаків після коми', () => {
      for (const item of all) {
        expect(Math.round(item.amount * 100) / 100).toBe(item.amount);
      }
    });
  });

  describe('кожен фільтр окремо', () => {
    it('car: один slug', async () => {
      await expectFiltered({ car: 'toyota' }, (i) => i.car.slug === 'toyota');
    });

    it('car: кілька slug через кому', async () => {
      await expectFiltered({ car: 'toyota,bmw' }, (i) =>
        ['toyota', 'bmw'].includes(i.car.slug),
      );
    });

    it('country', async () => {
      await expectFiltered(
        { country: 'Germany' },
        (i) => countryBySlug.get(i.car.slug) === 'Germany',
      );
    });

    it('category: одна', async () => {
      await expectFiltered(
        { category: 'Пальне' },
        (i) => i.category === 'Пальне',
      );
    });

    it('category: кілька через кому', async () => {
      await expectFiltered({ category: 'Мийка,Парковка' }, (i) =>
        ['Мийка', 'Парковка'].includes(i.category),
      );
    });

    it('dateFrom (включно)', async () => {
      const dateFrom = all[Math.floor(all.length / 2)].date;
      await expectFiltered({ dateFrom }, (i) => i.date >= dateFrom);
    });

    it('dateTo (включно)', async () => {
      const dateTo = all[Math.floor(all.length / 2)].date;
      await expectFiltered({ dateTo }, (i) => i.date <= dateTo);
    });

    it('minAmount (включно)', async () => {
      await expectFiltered({ minAmount: 5000 }, (i) => i.amount >= 5000);
    });

    it('maxAmount (включно)', async () => {
      await expectFiltered({ maxAmount: 300 }, (i) => i.amount <= 300);
    });

    it('search: без урахування регістру, зокрема для кирилиці', async () => {
      const predicate = (i: ExpenseItem) =>
        (i.description ?? '').toLowerCase().includes('повний');
      await expectFiltered({ search: 'ПОВНИЙ' }, predicate);
      await expectFiltered({ search: 'Повний' }, predicate);
    });

    it('search: % і _ шукаються буквально', async () => {
      expect((await listAll({ search: '%' })).total).toBe(0);
      expect((await listAll({ search: '_' })).total).toBe(0);
    });

    it('невідома машина чи категорія дає порожній результат', async () => {
      const body = await list({ car: 'lada', category: 'Невідома' });
      expect(body.total).toBe(0);
      expect(body.items).toEqual([]);
      expect(body.totalAmount).toBe(0);
    });
  });

  describe('сортування', () => {
    it('sort=amount&order=asc', async () => {
      const { items } = await listAll({ sort: 'amount', order: 'asc' });
      const amounts = items.map((i) => i.amount);
      expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
    });

    it('sort=amount (order за замовчуванням desc)', async () => {
      const { items } = await listAll({ sort: 'amount' });
      const amounts = items.map((i) => i.amount);
      expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
    });

    it('sort=category: при однаковому значенні — id DESC', async () => {
      const { items } = await listAll({ sort: 'category', order: 'asc' });
      for (let i = 1; i < items.length; i++) {
        const prev = items[i - 1];
        const cur = items[i];
        expect(prev.category <= cur.category).toBe(true);
        if (prev.category === cur.category) {
          expect(prev.id).toBeGreaterThan(cur.id);
        }
      }
    });
  });

  describe('комбінація фільтрів', () => {
    it('car + category + dateFrom + сортування', async () => {
      const dateFrom = all[all.length - 1].date;
      const body = await expectFiltered(
        {
          car: 'toyota,mazda',
          category: 'Пальне',
          dateFrom,
          sort: 'amount',
          order: 'desc',
        },
        (i) =>
          ['toyota', 'mazda'].includes(i.car.slug) &&
          i.category === 'Пальне' &&
          i.date >= dateFrom,
      );
      const amounts = body.items.map((i) => i.amount);
      expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
    });

    it('country + діапазон сум + діапазон дат', async () => {
      const dateFrom = all[Math.floor(all.length * 0.75)].date;
      const dateTo = all[Math.floor(all.length * 0.1)].date;
      await expectFiltered(
        {
          country: 'Japan',
          minAmount: 500,
          maxAmount: 10000,
          dateFrom,
          dateTo,
        },
        (i) =>
          countryBySlug.get(i.car.slug) === 'Japan' &&
          i.amount >= 500 &&
          i.amount <= 10000 &&
          i.date >= dateFrom &&
          i.date <= dateTo,
      );
    });
  });

  describe('total і totalAmount', () => {
    it('без фільтрів totalAmount дорівнює сумі всіх записів', async () => {
      const body = await list();
      expect(Math.round(body.totalAmount * 100)).toBe(sumCents(all));
    });

    it('рахуються з тими самими фільтрами, але без пагінації', async () => {
      const query = { category: 'Пальне' };
      const full = await listAll(query);
      const firstPage = await list({ ...query, limit: 5 });

      expect(firstPage.items).toHaveLength(5);
      expect(firstPage.total).toBe(full.total);
      expect(firstPage.totalAmount).toBe(full.totalAmount);
      expect(Math.round(full.totalAmount * 100)).toBe(sumCents(full.items));
    });
  });

  describe('валідація', () => {
    it('dateFrom > dateTo дає 400', async () => {
      const body = await expectBadRequest({
        dateFrom: '2026-06-01',
        dateTo: '2026-01-01',
      });
      expect(body.message).toBe(
        'Дата «від» не може бути пізнішою за дату «до».',
      );
    });

    it('minAmount > maxAmount дає 400', async () => {
      const body = await expectBadRequest({ minAmount: 100, maxAmount: 50 });
      expect(body.message).toBe(
        'Сума «від» не може бути більшою за суму «до».',
      );
    });

    it('sort=hack дає 400', async () => {
      const body = await expectBadRequest({ sort: 'hack' });
      expect(body.message).toContain('Сортування можливе лише за полями');
    });

    it.each([
      [{ order: 'up' }],
      [{ page: 0 }],
      [{ limit: 101 }],
      [{ limit: 'abc' }],
      [{ minAmount: -1 }],
      [{ maxAmount: '1.555' }],
      [{ dateFrom: '2026-02-30' }],
      [{ dateTo: '15.12.2026' }],
      [{ car: 'Toyota;DROP' }],
    ])('невалідний параметр %j дає 400', async (query) => {
      await expectBadRequest(query);
    });

    it('невідомий query-параметр дає 400', async () => {
      const body = await expectBadRequest({ hack: 1 });
      expect(body.message).toBe('Невідомий параметр запиту: hack.');
    });
  });

  describe('/api/expenses/categories', () => {
    it('повертає унікальні відсортовані категорії', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/expenses/categories')
        .expect(200);
      const expected = [...new Set(all.map((i) => i.category))].sort();
      expect(res.body).toEqual(expected);
    });
  });

  describe('/api/expenses/stats', () => {
    interface Stats {
      byCategory: { category: string; count: number; total: number }[];
      byCar: { slug: string; name: string; count: number; total: number }[];
    }

    it('групування збігається з даними списку', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/expenses/stats')
        .expect(200);
      const stats = res.body as Stats;

      for (const row of stats.byCategory) {
        const items = all.filter((i) => i.category === row.category);
        expect(row.count).toBe(items.length);
        expect(Math.round(row.total * 100)).toBe(sumCents(items));
      }
      for (const row of stats.byCar) {
        const items = all.filter((i) => i.car.slug === row.slug);
        expect(row.count).toBe(items.length);
        expect(Math.round(row.total * 100)).toBe(sumCents(items));
      }
      const totalCount = stats.byCategory.reduce((s, r) => s + r.count, 0);
      expect(totalCount).toBe(all.length);
    });

    it('враховує фільтри', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/expenses/stats')
        .query({ country: 'Germany' })
        .expect(200);
      const stats = res.body as Stats;
      expect(stats.byCar.map((r) => r.slug).sort()).toEqual([
        'bmw',
        'volkswagen',
      ]);
    });

    it('не приймає параметри пагінації', async () => {
      await request(app.getHttpServer())
        .get('/api/expenses/stats')
        .query({ page: 1 })
        .expect(400);
    });
  });
});
