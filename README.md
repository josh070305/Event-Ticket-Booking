# EventPulse — Event Ticket Booking System

A full-stack Event Ticket Booking application built with strict Test-Driven Development (TDD), clean layered architecture, transactional seat reservation, and a responsive React + Tailwind CSS interface.

## Features

- **Role-Based Authentication**: Public user registration (always assigned `USER`) and JWT login; role-protected routes (`USER` and `ADMIN`).
- **Upcoming Event Dashboard**: Displays upcoming non-deleted events sorted soonest first, with combinable search filters (`name`, `venue`, `category`, date/time range, price range) and reset.
- **Transactional Ticket Booking**: Atomic seat reservation with conditional updates (`seatsAvailable >= tickets`) to prevent overselling, price snapshot at booking time, and live total calculation in the booking modal.
- **Booking Management**: Users can view their bookings with event details and cancel confirmed bookings before the event starts to return seats once.
- **Admin Event Management**: Admins can create, update, delete (soft-delete guarded by confirmed bookings), and add seats to events.

## Tech Stack

- **Backend**: Node.js, TypeScript, Express 4, Prisma 6, SQLite (file database), `jsonwebtoken`, `bcryptjs`, `zod@3`, `dotenv`, `tsx`
- **Backend Tests**: Vitest, Supertest, `@vitest/coverage-v8`
- **Frontend**: HTML5, CSS3, React 18, TypeScript, Vite, Tailwind CSS 4 (`@tailwindcss/vite`), React Router 6
- **Frontend Tests**: Vitest, React Testing Library, jsdom

## Prerequisites

- **Node.js** 20 or newer (`node -v`)
- **npm** (`npm -v`)
- **Git** (`git --version`)

## Backend Setup & Run

```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:push
npm run seed
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.
The backend runs on `http://localhost:4000` by default (configurable via `PORT` in `backend/.env`).

### Creating the Admin Account

Admin accounts cannot be created through `/api/auth/register` (that endpoint always creates `USER` accounts and ignores any client-supplied `role`).
Instead, configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` and run:

```bash
cd backend
npm run seed
```

The idempotent seed script in `backend/prisma/seed.ts` creates or updates the admin user from `.env` and seeds 5 upcoming sample events.

## Frontend Setup & Run

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:4000` via `frontend/vite.config.ts`.

To create a production build:

```bash
cd frontend
npm run build
```

## Running Tests

### Backend Tests & Coverage

Tests use an isolated SQLite file database (`file:./test.db`) synced via `prisma db push --skip-generate` in global setup, with tables cleared before each test and `fileParallelism: false`.

```bash
cd backend
npm test
npm run test:coverage
```

### Frontend Tests

```bash
cd frontend
npm test
```

See [TEST_REPORT.md](./TEST_REPORT.md) for full captured test and coverage outputs.

## API Reference

All `/api/events` and `/api/bookings` endpoints require `Authorization: Bearer <JWT>`.
Error responses use `{ "error": { "message": "..." } }` with status codes `400`, `401`, `403`, `404`, and `409`.

| Method & Path | Access | Behaviour |
|---|---|---|
| `GET /api/health` | Public | Returns `{ "status": "ok" }` |
| `POST /api/auth/register` | Public | Registers user (`name`, `email`, `password` min 8); always assigns `USER` |
| `POST /api/auth/login` | Public | Authenticates user and returns `{ token, user: { id, name, email, role } }` |
| `POST /api/events` | Admin | Creates a new event (unique `code`) |
| `GET /api/events` | User | Lists all upcoming non-deleted events, soonest first |
| `GET /api/events/search` | User | Filters upcoming events by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `PUT /api/events/:id` | Admin | Updates event fields while enforcing unique `code` |
| `DELETE /api/events/:id` | Admin | Soft-deletes event if no confirmed bookings exist (`409` otherwise) |
| `POST /api/events/:id/book` | User | Books `{ tickets }` atomically inside a DB transaction |
| `POST /api/events/:id/add-seats` | Admin | Adds `{ seats }` (>= 1 whole number) to available seats |
| `GET /api/bookings/me` | User | Returns authenticated user's bookings with event details |
| `POST /api/bookings/:id/cancel` | Owner | Cancels own confirmed booking before event starts and returns seats once |

## Business Rules & Assumptions

1. **Unique Event Codes**: Enforced on both create and update (`409 Conflict`). Soft-deleted events keep their code reserved so historical records never collide with new events.
2. **Paise Integer Storage**: The API accepts and returns `price` and `totalPrice` in rupees, while the SQLite database stores integer `priceInPaise` and `totalPriceInPaise` (`Math.round(price * 100)`) to avoid floating-point rounding inaccuracies.
3. **Soft Delete Behaviour**: Deleting an event with confirmed bookings returns `409 Conflict` (only booking owners may cancel). Events with no confirmed bookings (including those with only cancelled bookings) are soft-deleted by setting `deletedAt`, hiding them from listing, search, updates, and bookings while preserving historical booking records.
4. **Booking Price Snapshot**: `totalPriceInPaise` is computed at booking time (`event.priceInPaise * tickets`) and stored on the booking row so future event price updates do not alter past bookings.
5. **Concurrency Safety**: Booking uses a conditional `updateMany` (`seatsAvailable >= tickets`) inside a Prisma transaction; cancellation uses a conditional `updateMany` (`status = confirmed`) inside a transaction with SQLite busy-lock retry handling so seats are never oversold or returned twice.
6. **Whole-Number Validation**: `tickets` for booking and `seats` for `add-seats` must be whole JSON numbers `>= 1`. Invalid values return `400` without mutating seats.

## Screenshots

### Login Page
![Login Page](screenshots/login%20page.png)

### Upcoming Events Dashboard
![Upcoming Events Dashboard](screenshots/dashboard%20page.png)

### Search & Filters
![Search and Filters](screenshots/search%20page.png)

### My Bookings
![My Bookings](screenshots/my%20booking%20page.png)

### Admin Event Management
![Admin Event Management](screenshots/admin%20page.png)

## My AI Usage

- **Gemini 4 Hydrogen (Antigravity)**: Used as a pair-programming assistant to scaffold the backend and frontend folder structure, write failing TDD tests first (`test(red)`), implement backend services/controllers/routes/middleware (`feat(green)`), refactor duplicated helpers, build the React + Tailwind CSS frontend components/pages/tests, and draft project documentation. Every command, database push, seed run, test suite, and build was executed and verified locally.

- **Reflection**: Using an AI pair programmer accelerated scaffolding, Express/Prisma boilerplate, and Tailwind UI layout while keeping the code readable and modular. Following strict red-green-refactor TDD forced every business rule—such as integer paise storage, atomic seat decrements, soft deletes, and owner-only cancellation—to fail first and prove itself with tests rather than trusting generated code blindly. Testing the app manually in the browser and verifying the clean-room setup from scratch helped catch small edge cases early (such as distinguishing the backend API port from the Vite frontend URL and verifying booking price snapshots after an admin price update).
