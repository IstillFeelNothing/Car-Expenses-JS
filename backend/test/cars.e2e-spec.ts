import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { SEED_CARS } from '../src/seed/seed-data';
import { createTestApp } from './utils/create-test-app';
import { ErrorBody, ExpenseItem, ExpenseList, sumCents } from './utils/types';

interface CarItem {
  id: number;
  slug: string;
  name: string;
  country: string;
  expensesCount: number;
  expensesTotal: number;
}

describe('/api/cars (e2e)', () => {
  let app: INestApplication;

  const getCars = async (query: Record<string, string> = {}) => {
    const res = await request(app.getHttpServer())
      .get('/api/cars')
      .query(query)
      .expect(200);
    return res.body as CarItem[];
  };

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('повертає всі машини, відсортовані за name', async () => {
    const cars = await getCars();
    expect(cars).toHaveLength(SEED_CARS.length);
    const names = cars.map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it('expensesCount і expensesTotal збігаються з витратами машини', async () => {
    const cars = await getCars();
    const res = await request(app.getHttpServer())
      .get('/api/expenses')
      .query({ limit: 100 })
      .expect(200);
    const expenses = (res.body as ExpenseList).items;

    for (const car of cars) {
      const own = expenses.filter((e) => e.car.slug === car.slug);
      expect(car.expensesCount).toBe(own.length);
      expect(Math.round(car.expensesTotal * 100)).toBe(sumCents(own));
    }
  });

  it('фільтр country', async () => {
    const cars = await getCars({ country: 'Germany' });
    expect(cars.map((c) => c.slug)).toEqual(['bmw', 'volkswagen']);
  });

  it('фільтр search без урахування регістру', async () => {
    const cars = await getCars({ search: 'SU' });
    expect(cars.map((c) => c.slug)).toEqual(['mitsubishi', 'subaru']);
  });

  it('невідомий параметр дає 400', async () => {
    await request(app.getHttpServer()).get('/api/cars?foo=1').expect(400);
  });

  it('/api/cars/countries повертає унікальні відсортовані країни', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/cars/countries')
      .expect(200);
    expect(res.body).toEqual(['Czech Republic', 'Germany', 'Japan', 'USA']);
  });

  describe('/api/cars/:slug/expenses', () => {
    it('повертає витрати машини за date DESC, id DESC', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/cars/toyota/expenses')
        .expect(200);
      const items = res.body as ExpenseItem[];

      expect(items.length).toBeGreaterThan(0);
      expect(items.every((i) => i.car.slug === 'toyota')).toBe(true);
      for (let i = 1; i < items.length; i++) {
        const prev = items[i - 1];
        const cur = items[i];
        expect(
          prev.date > cur.date || (prev.date === cur.date && prev.id > cur.id),
        ).toBe(true);
      }
    });

    it.each(['unknown', 'Toyota', 'bad_slug'])(
      '/api/cars/%s/expenses дає 404',
      async (slug) => {
        const res = await request(app.getHttpServer())
          .get(`/api/cars/${slug}/expenses`)
          .expect(404);
        expect(res.body as ErrorBody).toEqual({
          statusCode: 404,
          message: 'Машину не знайдено',
          error: 'Not Found',
        });
      },
    );
  });
});
