# FuelStation

Учебный веб-сервис мониторинга сетей АЗС: список и карта заправок, остатки топлива, роли пользователей, ручное обновление и суточная симуляция расхода.

## Стек

- **Backend:** Node.js, Express, JavaScript, Prisma, PostgreSQL, Zod, JWT, bcryptjs, node-cron
- **Frontend:** React, Vite, JavaScript, React Router, Yandex Maps JS API
- **Тесты:** Jest, Supertest
- **Инфра:** Docker Compose, Nginx (клиент), PostgreSQL 16

## Роли

| Роль | Возможности |
|------|-------------|
| **USER** | Регистрация, вход, просмотр списка, карты и карточки АЗС |
| **ADMIN** | Всё то же + PATCH остатков/цен и запуск симуляции |

При первой инициализации задайте `SEED_ADMIN_PASSWORD` (от 12 символов и до 72 байт). Seed создаст администратора `admin@gazprom.ru`. При повторном запуске пароль и данные сохраняются.

## Структура папок (слои backend)

```
server/src/
  routes/        URL и middleware
  controllers/   req → service → res
  services/      бизнес-логика и Prisma
  schemas/       Zod
  middleware/    auth, роли, валидация, ошибки
  lib/           prisma, HttpError, расчёт статуса
client/src/
  api/ pages/ components/ hooks/ utils/
```

Сервис не знает про `req`/`res`. Контроллер тонкий. Ошибки — `throw` и `errorHandler`.

## Запуск через Docker

Скопируйте `.env.example` в `.env`, задайте пароль БД, `JWT_SECRET` и ключ Яндекс.Карт (переменная `VITE_YANDEX_MAPS_KEY`, сам ключ в git не кладём). Docker-сборка клиента ходит в API через Nginx (`/api` → `server:3000`), поэтому в образ не прошивается `localhost:3000`.

```bash
sh scripts/prepare-routing.sh
docker compose up -d --build
```

- Клиент: http://localhost:5173
- API: http://localhost:3000
- Health: http://localhost:3000/health
- Postgres внутри Compose слушает 5432; на хост пробрасывается `${POSTGRES_PORT:-5432}` (если 5432 занят локальным Postgres, задайте `POSTGRES_PORT=5433` в `.env`)

## Запуск локально без Docker

Нужен PostgreSQL (можно только сервис `db` из compose). В `server/.env` укажите `DATABASE_URL` и `JWT_SECRET`. В корневом `.env` — `VITE_API_URL` и `VITE_YANDEX_MAPS_KEY`.

```bash
cd server && npm install && npx prisma migrate dev && node --env-file=.env prisma/seed.js && npm run dev
```

```bash
cd client && npm install && npm run dev
```

Тесты (из `server`, задайте DATABASE_URL отдельной базы с суффиксом `_test` и примените к ней миграции):

```bash
cd server && npm test
```

## Возможности

- Регистрация, вход, JWT на 7 дней, профиль `/api/v1/auth/me`
- Список АЗС с сетью и топливом, карточка станции, маршрут в Яндекс.Картах
- Фильтры: тип топлива, статус, адрес, радиус от геолокации
- Карта с метками; клик открывает карточку; точка «вы здесь»
- Админка: правка status / currentLiters / price
- Симуляция расхода (cron раз в сутки и POST для ADMIN)
- Журнал `FuelEvent` (MANUAL и SIMULATION)

## ERD

```mermaid
erDiagram
  User ||--o{ FuelEvent : "comment=userId при MANUAL"
  Network ||--o{ Station : has
  Station ||--o{ StationFuel : has
  FuelType ||--o{ StationFuel : has
  StationFuel ||--o{ FuelEvent : history

  User {
    string id
    string email
    string passwordHash
    string fullName
    enum role
  }
  Network {
    string id
    string name
  }
  Station {
    string id
    string name
    float lat
    float lng
  }
  FuelType {
    string id
    string code
  }
  StationFuel {
    string id
    enum status
    float price
    float currentLiters
    float capacityLiters
  }
  FuelEvent {
    string id
    enum eventType
    float oldLiters
    float newLiters
  }
```

Связь User ↔ FuelEvent логическая: в поле `comment` пишется `userId` при ручном изменении.

## Скриншоты

Добавьте файлы после защиты интерфейса:

- `docs/screenshots/stations.png` — список и фильтры
- `docs/screenshots/map.png` — карта
- `docs/screenshots/detail.png` — карточка АЗС
- `docs/screenshots/admin.png` — админка

## Документы к отчётам

Папка `docs/`: требования, БД, API, деплой, архитектура, UX, вопросы к защите.

## Идеи на будущее

- Поиск ближайшей АЗС с нужным топливом на сервере
- Уведомления, когда топливо переходит в LOW / OUT
- Несколько городов и сети с логотипами
- История цен на графике
- Восстановление пароля и refresh-токены


### Маршрут и подсказки

В локальном режиме HTTP-ключи `YANDEX_GEOCODER_KEY` и `YANDEX_SUGGEST_KEY` задаются в `server/.env`. Docker Compose берёт их из корневого
`.env`. Ключ отображения карты `VITE_YANDEX_MAPS_KEY` задаётся в корневом `.env`.
По умолчанию клиент использует тот же origin. В Vite действует прокси на порт 3000,
в Docker проксирование выполняет Nginx. Для отдельного origin задайте
`VITE_API_URL` у клиента и `CORS_ORIGINS` (список через запятую) у сервера.

Через 600 мс после изменения поля клиент геокодирует введённый адрес и запрашивает
автомобильный маршрут. Локальный OSRM рассчитывает его по данным OpenStreetMap для
Москвы и ближайшего Подмосковья. Расчёт времени основан на дорожном графе.
При первом запуске скрипт загружает дорожные данные в `.routing-data` и
готовит граф. Для разработки с Vite и локальным Node запустите контейнер
`docker compose up -d routing`. Express использует `OSRM_URL` или порт 5000.

## Практические занятия №25–32

- `npm test --prefix server -- --runInBand` запускает тесты на отдельной
  PostgreSQL с именем, оканчивающимся на `_test`. Сначала примените миграции.
- `SMOKE_ROUTING=1 node scripts/smoke.mjs` проверяет работающий сайт,
  PostgreSQL и OSRM. `node scripts/load-test.mjs` прогоняет 500 запросов
  к локальному стенду. Настройки: LOAD_URL, LOAD_REQUESTS, LOAD_CONCURRENCY.
- [Развёртывание и CI/CD](docs/deploy.md) и [мониторинг](docs/observability.md).
- Посетитель может оставить отзыв без аккаунта и отдельно разрешить
  аналитику. Администратор видит результаты на странице `/admin/insights`.
