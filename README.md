# Car Expenses (NestJS + React)

Облік витрат на автомобілі. Перенесення проєкту
[IstillFeelNothing/Car-Expenses](https://github.com/IstillFeelNothing/Car-Expenses)
із Symfony на новий стек: API на **NestJS** і мінімальний фронтенд на **React**.

API віддає машини й витрати з СУБД з фільтрами, сортуванням і пагінацією.
**Уся фільтрація виконується на бекенді SQL-запитом** (TypeORM QueryBuilder з
параметрами); фронтенд лише передає параметри в API і показує результат.

## Стек

| Частина  | Технології |
|----------|------------|
| Бекенд   | Node.js 20+, TypeScript, NestJS 10, TypeORM 0.3, SQLite (`better-sqlite3`), `class-validator`, `class-transformer`, `@nestjs/swagger` |
| Фронтенд | React 18, Vite, TypeScript, звичайний CSS без UI-бібліотек |
| Тести    | Jest + supertest (e2e на in-memory SQLite) |

## Структура

```
.
├── backend/              NestJS API
│   ├── src/cars/         GET /api/cars, /countries, /:slug/expenses
│   ├── src/expenses/     GET /api/expenses, /categories, /stats
│   ├── src/seed/         cars.json з оригіналу + детермінований генератор витрат
│   ├── src/common/       фільтр помилок, валідатори, утиліти (гроші, LIKE)
│   └── test/             e2e-тести
├── frontend/             React + Vite
│   └── src/              api.ts, App.tsx, components/
└── package.json          npm run dev — бекенд і фронтенд разом
```

## Запуск

Потрібен Node.js 20 або новіший.

```bash
cd backend && npm install && npm run start:dev   # http://localhost:3000/api, сід заповниться сам
cd frontend && npm install && npm run dev        # http://localhost:5173
```

Або все разом із кореня репозиторію:

```bash
npm run install:all   # залежності кореня, backend і frontend
npm run dev           # бекенд (:3000) і фронтенд (:5173) через concurrently
```

Фронтенд звертається до `/api`, а Vite проксіює ці запити на `http://localhost:3000`.

Документація Swagger: **http://localhost:3000/api/docs** (JSON-схема — `/api/docs-json`).

### База даних і сід

- Файл БД: `backend/data/app.db` (папка створюється автоматично, у git не потрапляє).
- Під час старту, якщо таблиця `car` порожня, БД заповнюється автоматично:
  10 машин (6 японських з оригінального `cars.json` + BMW, Volkswagen, Ford, Skoda)
  і 100 витрат за останні 12 місяців у 8 категоріях.
- Генератор витрат детермінований (mulberry32 з фіксованим seed), тож суми,
  категорії й описи однакові при кожному запуску. Дати рахуються від поточного дня.
- Перезаповнити БД з нуля (очищає таблиці й скидає id):

  ```bash
  cd backend && npm run seed
  ```

### Змінні оточення бекенду

| Змінна          | За замовчуванням | Опис |
|-----------------|------------------|------|
| `PORT`          | `3000`           | Порт API |
| `DATABASE_PATH` | `data/app.db`    | Шлях до файлу SQLite (`:memory:` — у пам'яті) |
| `DB_LOGGING`    | —                | `true` виводить SQL-запити в консоль |

`DB_LOGGING=true npm run start:dev` зручно, щоб побачити, як кожен фільтр змінює SQL.

## API

Усі маршрути мають префікс `/api`. Невідомі query-параметри дають `400`.

| Метод | Маршрут | Опис |
|-------|---------|------|
| GET | `/api/cars` | Машини з `expensesCount` і `expensesTotal` (один запит LEFT JOIN + GROUP BY), за `name ASC` |
| GET | `/api/cars/countries` | Унікальні країни, відсортовані |
| GET | `/api/cars/:slug/expenses` | Витрати машини за `date DESC, id DESC`; невідомий slug — `404` |
| GET | `/api/expenses` | Витрати з фільтрами, сортуванням і пагінацією |
| GET | `/api/expenses/categories` | Унікальні категорії з БД, відсортовані |
| GET | `/api/expenses/stats` | Кількість і сума за категоріями та машинами (GROUP BY), ті самі фільтри |

### `GET /api/cars`

| Параметр | Умова |
|----------|-------|
| `country` | точний збіг |
| `search`  | пошук у `name` без урахування регістру (LIKE) |

### `GET /api/expenses`

| Параметр | Тип | Умова SQL |
|----------|-----|-----------|
| `car` | slug, кілька через кому | `c.slug IN (...)` |
| `country` | рядок | `c.country = :country` |
| `category` | рядок, кілька через кому | `e.category IN (...)` |
| `dateFrom` | `РРРР-ММ-ДД` | `e.date >= :dateFrom` |
| `dateTo` | `РРРР-ММ-ДД` | `e.date <= :dateTo` |
| `minAmount` | число ≥ 0 | `e.amount >= :minAmount` |
| `maxAmount` | число ≥ 0 | `e.amount <= :maxAmount` |
| `search` | рядок | LIKE за `description` без урахування регістру |
| `sort` | `date` \| `amount` \| `category` | лише з білого списку, за замовчуванням `date` |
| `order` | `asc` \| `desc` | за замовчуванням `desc` |
| `page` | ціле ≥ 1 | за замовчуванням `1` |
| `limit` | ціле 1–100 | за замовчуванням `20` |

Друге поле сортування завжди `e.id DESC`, тож порядок стабільний. `total` і
`totalAmount` рахуються з тими самими фільтрами, але без пагінації. Суми
підсумовуються в копійках (цілими числами), тому похибок float немає.

```json
{
  "items": [
    { "id": 1, "amount": 1250.5, "category": "Пальне", "date": "2026-11-03",
      "description": "Повний бак", "car": { "slug": "toyota", "name": "Toyota" } }
  ],
  "total": 57,
  "page": 1,
  "limit": 20,
  "totalAmount": 84321.75
}
```

`/api/expenses/stats` приймає ті самі фільтри, але без `page`, `limit`, `sort`, `order`:

```json
{
  "byCategory": [{ "category": "Пальне", "count": 39, "total": 67050.38 }],
  "byCar": [{ "slug": "bmw", "name": "BMW", "count": 7, "total": 63395.58 }]
}
```

### Приклади запитів

```http
GET /api/expenses?car=toyota&category=Пальне&dateFrom=2026-06-01&sort=amount&order=desc
GET /api/expenses?car=toyota,honda&minAmount=1000&maxAmount=5000&page=2&limit=10
GET /api/expenses?country=Germany&search=бак
GET /api/expenses/stats?country=Japan&dateFrom=2026-01-01
GET /api/cars?country=Germany
GET /api/cars?search=su
GET /api/cars/toyota/expenses
```

З `curl` кирилицю в параметрах варто кодувати:

```bash
curl -G http://localhost:3000/api/expenses \
  --data-urlencode "category=Пальне" -d car=toyota -d sort=amount
```

### Помилки

Усі помилки мають формат `{ statusCode, message, error }`, повідомлення українською:

```json
{ "statusCode": 400, "message": "Дата «від» не може бути пізнішою за дату «до».", "error": "Bad Request" }
{ "statusCode": 400, "message": "Сортування можливе лише за полями: date, amount, category.", "error": "Bad Request" }
{ "statusCode": 400, "message": "Невідомий параметр запиту: hack.", "error": "Bad Request" }
{ "statusCode": 404, "message": "Машину не знайдено", "error": "Not Found" }
```

## Фронтенд

Одна сторінка (`frontend/src/App.tsx`):

- **Фільтри**: машина, країна, категорія, дата від/до, сума від/до, пошук в описі
  (debounce 400 мс), кнопка «Скинути фільтри»
- **Підсумок**: кількість записів і загальна сума за поточними фільтрами
- **Таблиця**: Дата | Машина | Категорія | Сума | Опис; клік по заголовку «Дата»,
  «Сума» чи «Категорія» змінює сортування
- **Пагінація**: «Назад», «Сторінка X з Y», «Далі»
- **Статистика за категоріями**: горизонтальні смужки на CSS

Фільтри, сортування й сторінка зберігаються в URL, тож переживають
перезавантаження і ними можна поділитися. Будь-яка зміна фільтра скидає сторінку
на першу; попередній незавершений запит скасовується через `AbortController`.
Порожні фільтри в запит не потрапляють. Показуються стани «Завантаження…»,
«Нічого не знайдено за цими фільтрами» і текст помилки від бекенду.

## Тести і збірка

```bash
cd backend && npm run test:e2e   # e2e-тести API на in-memory SQLite
cd backend && npm run build
cd frontend && npm run build     # tsc + vite build
```

e2e-тести перевіряють кожен фільтр `/api/expenses` окремо і в комбінаціях
(результат порівнюється з відфільтрованим повним списком), `total`/`totalAmount`,
сортування, пагінацію, `/categories`, `/stats`, `400` для невалідних параметрів
(`dateFrom > dateTo`, `sort=hack`, …) і `404` для невідомої машини.
