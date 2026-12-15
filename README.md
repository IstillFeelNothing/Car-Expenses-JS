# Car Expenses

Вебсервіс для обліку витрат на автомобілі. Це перенесення проєкту
[IstillFeelNothing/Car-Expenses](https://github.com/IstillFeelNothing/Car-Expenses)
із Symfony на JavaScript-стек. Дані зберігаються в SQLite і доступні двома шляхами:

- JSON API на **NestJS** з фільтрами, сортуванням і пагінацією;
- односторінковий фронтенд на **React**, який читає цей API.

Уся фільтрація виконується на бекенді одним SQL-запитом (TypeORM QueryBuilder з
параметрами). Фронтенд лише передає параметри в API і показує результат.

## Вимоги

- Node.js 20 або новіший, npm.
- Окремо встановлювати СУБД не потрібно: SQLite працює через `better-sqlite3`.

| Частина  | Технології |
|----------|------------|
| Бекенд   | TypeScript, NestJS 10, TypeORM 0.3, SQLite (`better-sqlite3`), `class-validator`, `class-transformer`, `@nestjs/swagger` |
| Фронтенд | React 18, Vite, TypeScript, звичайний CSS без UI-бібліотек |
| Тести    | Jest + supertest (e2e на in-memory SQLite) |

## Встановлення

Усі залежності одразу (корінь, `backend`, `frontend`):

```bash
npm run install:all
```

Або окремо:

```bash
cd backend && npm install
cd frontend && npm install
```

### Змінні оточення бекенду

| Змінна          | За замовчуванням | Опис |
|-----------------|------------------|------|
| `PORT`          | `3000`           | Порт API |
| `DATABASE_PATH` | `data/app.db`    | Шлях до файлу SQLite (`:memory:` — у пам'яті) |
| `DB_LOGGING`    | —                | `true` виводить SQL-запити в консоль |

Міграції запускати не потрібно: схема створюється під час старту.

## Дані

Файл БД — `backend/data/app.db`. Папка створюється автоматично й у git не потрапляє.

Під час старту, якщо таблиця `car` порожня, БД заповнюється сама:

- 10 машин: 6 японських з оригінального `cars.json` + BMW, Volkswagen, Ford, Skoda;
- 100 витрат за останні 12 місяців у 8 категоріях.

Генератор витрат детермінований (mulberry32 з фіксованим seed), тому суми,
категорії й описи однакові при кожному запуску. Дати рахуються від поточного дня.

Перезаповнити БД з нуля (очищає таблиці й скидає id):

```bash
cd backend && npm run seed
```

## Запуск сервера

Бекенд і фронтенд разом із кореня репозиторію (через `concurrently`):

```bash
npm run dev
```

Або окремо:

```bash
cd backend && npm run start:dev   # http://localhost:3000/api
cd frontend && npm run dev        # http://localhost:5173
```

Фронтенд звертається до `/api`, а Vite проксіює ці запити на `http://localhost:3000`.

Щоб бачити, як кожен фільтр змінює SQL:

```bash
cd backend && DB_LOGGING=true npm run start:dev
```

## Сторінки

| Адреса | Опис |
|--------|------|
| `http://localhost:5173/` | Фронтенд: фільтри, таблиця витрат, пагінація, статистика |
| `http://localhost:3000/api/docs` | Документація Swagger |
| `http://localhost:3000/api/docs-json` | JSON-схема OpenAPI |

## JSON API

Усі маршрути мають префікс `/api`, приймають лише `GET`. Невідомі query-параметри дають `400`.

| Метод | Маршрут | Опис |
|-------|---------|------|
| GET | `/api/cars` | Машини з `expensesCount` і `expensesTotal` (один запит LEFT JOIN + GROUP BY), за `name ASC` |
| GET | `/api/cars/countries` | Унікальні країни, відсортовані |
| GET | `/api/cars/:slug/expenses` | Витрати машини за `date DESC, id DESC` |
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
`totalAmount` рахуються з тими самими фільтрами, але без пагінації.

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

### `GET /api/expenses/stats`

Приймає ті самі фільтри, але без `page`, `limit`, `sort`, `order`:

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

Усі помилки мають формат `{ statusCode, message, error }`, повідомлення українською.

| Статус | Коли | Приклад `message` |
|--------|------|-------------------|
| `400` | `dateFrom` пізніше за `dateTo` | `Дата «від» не може бути пізнішою за дату «до».` |
| `400` | `sort` не з білого списку | `Сортування можливе лише за полями: date, amount, category.` |
| `400` | невідомий query-параметр | `Невідомий параметр запиту: hack.` |
| `404` | невідомий slug машини | `Машину не знайдено` |

```json
{ "statusCode": 404, "message": "Машину не знайдено", "error": "Not Found" }
```

## Фронтенд

Одна сторінка (`frontend/src/App.tsx`):

- **Фільтри**: машина, країна, категорія, дата від/до, сума від/до, пошук в описі
  (debounce 400 мс), кнопка «Скинути фільтри».
- **Підсумок**: кількість записів і загальна сума за поточними фільтрами.
- **Таблиця**: Дата | Машина | Категорія | Сума | Опис; клік по заголовку «Дата»,
  «Сума» чи «Категорія» змінює сортування.
- **Пагінація**: «Назад», «Сторінка X з Y», «Далі».
- **Статистика за категоріями**: горизонтальні смужки на CSS.

Фільтри, сортування й сторінка зберігаються в URL, тож переживають
перезавантаження і ними можна поділитися. Будь-яка зміна фільтра скидає сторінку
на першу; попередній незавершений запит скасовується через `AbortController`.
Порожні фільтри в запит не потрапляють. Показуються стани «Завантаження…»,
«Нічого не знайдено за цими фільтрами» і текст помилки від бекенду.

## Тестування

```bash
cd backend && npm run test:e2e   # e2e-тести API на in-memory SQLite
cd backend && npm run build
cd frontend && npm run build     # tsc + vite build
```

## Примітки

- СУБД — SQLite, окремий сервер бази не потрібен.
- Суми підсумовуються в копійках (цілими числами), тому похибок float немає.
- Порядок сортування задається лише з білого списку, усі значення фільтрів
  передаються в SQL як параметри.
- Фронтенд без UI-бібліотек, лише React і звичайний CSS.
- Файл БД (`backend/data/`) у git не потрапляє.
