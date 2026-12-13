# MASTER PROMPT: Event Ticket Booking System (TDD Kata)

You are my pair programmer. Build the project below in this empty folder. I must submit TODAY, and I must be able to explain every file in an interview, so keep the code simple, clean and readable.

## 0. Working rules (follow strictly)
1. Before coding, check `node -v` (20 or newer), `npm -v`, `git --version`, `git config user.name` and `git config user.email`. Tell me if anything is missing.
2. Work phase by phase (section 9). Run commands yourself and show me the real output. Never say something passes unless you ran it.
3. TDD is mandatory for all backend logic. For each behaviour:
   - write the test, run it, confirm it FAILS for the right reason, commit `test(red): ...`
   - write the minimum code to pass, run all tests, commit `feat(green): ...`
   - clean up if useful, run all tests, commit `refactor: ...`
4. Never fake history: no backdating, no squashing, no rewriting commits, no invented test reports.
5. Every commit you help with must end with your real tool name, after two empty lines:

```
feat(green): book tickets with seat check

Used <tool> to draft the service; reviewed the validation logic.


Co-authored-by: <AI Tool Name> <AI@users.noreply.github.com>
```

6. If a command fails, find the cause and fix it before moving on. Never delete or weaken a test to make it pass.
7. Write original code. Do not copy from other repositories.
8. After each phase, explain in 3 to 5 simple lines what you built and why.

## 1. Stack (do not change)
- Backend: Node.js, TypeScript, Express 4, Prisma 6 (`prisma@6`, `@prisma/client@6`), SQLite file database (NOT in-memory), `jsonwebtoken`, `bcryptjs`, `zod@3`, `dotenv`, `tsx` to run.
- Backend tests: Vitest, Supertest, `@vitest/coverage-v8` (same major version as Vitest).
- Frontend: HTML5, CSS3, React 18, TypeScript, Vite, Tailwind CSS 4 (use the `@tailwindcss/vite` plugin and `@import "tailwindcss";`), React Router 6.
- Frontend tests: Vitest, React Testing Library, jsdom.
- Vite dev proxy: `/api` to `http://localhost:4000`.

## 2. Folder structure
```
event-ticket-booking/
  README.md
  TEST_REPORT.md
  .gitignore
  prompts/
  screenshots/
  backend/
    package.json  tsconfig.json  vitest.config.ts  .env.example
    prisma/schema.prisma  prisma/seed.ts
    src/server.ts  src/app.ts
    src/config/env.ts
    src/db/prisma.ts
    src/routes/        auth.routes.ts  event.routes.ts  booking.routes.ts
    src/controllers/   auth.controller.ts  event.controller.ts  booking.controller.ts
    src/services/      auth.service.ts  event.service.ts  booking.service.ts
    src/middleware/    authenticate.ts  requireAdmin.ts  errorHandler.ts
    src/validation/    schemas.ts
    src/errors/        AppError.ts
    tests/             setup.ts  helpers.ts  auth.test.ts  events.test.ts  search.test.ts  bookings.test.ts
  frontend/
    package.json  vite.config.ts  index.html  tsconfig.json
    src/main.tsx  src/App.tsx  src/index.css  src/types.ts
    src/api/client.ts
    src/context/AuthContext.tsx
    src/components/    Navbar  ProtectedRoute  EventCard  SearchFilters  BookModal  EventForm  AddSeatsForm
    src/pages/         Login  Register  Dashboard  MyBookings  Admin
    src/test/
```
Layering: route -> middleware -> controller (HTTP only) -> service (business rules) -> Prisma.

## 3. Data model
- User: id, name, email (unique), passwordHash, role (`USER` or `ADMIN`), createdAt
- Event: id, code (unique), name, venue, category, dateTime, priceInPaise (integer), seatsAvailable (integer), deletedAt (nullable)
- Booking: id, userId, eventId, tickets, totalPriceInPaise, bookedAt, status (`confirmed` or `cancelled`)

The API accepts and returns `price` / `totalPrice` in rupees; store integer paise to avoid rounding errors.

## 4. API
All `/api/events` and `/api/bookings` endpoints require `Authorization: Bearer <JWT>`.

| Method and path | Who | Behaviour |
|---|---|---|
| POST /api/auth/register | public | name, email, password (min 8). Always creates role USER; ignore any role sent |
| POST /api/auth/login | public | returns token and user {id, name, email, role} |
| POST /api/events | admin | add event |
| GET /api/events | user | all upcoming events, soonest first |
| GET /api/events/search | user | query: name, venue, category, from, to, minPrice, maxPrice; combinable; upcoming only |
| PUT /api/events/:id | admin | update event |
| DELETE /api/events/:id | admin | delete event |
| POST /api/events/:id/book | user | body `{ "tickets": 2 }` |
| POST /api/events/:id/add-seats | admin | body `{ "seats": 50 }` |
| GET /api/bookings/me | user | own bookings with event details |
| POST /api/bookings/:id/cancel | owner | cancel booking |

Declare `/events/search` before any `/events/:id` route.
Errors use one shape: `{ "error": { "message": "..." } }` with 400 (invalid input), 401 (no or bad token), 403 (not allowed), 404 (not found), 409 (conflict).

## 5. Business rules (each needs its own tests)
1. Event code is unique. Create AND update with an existing code -> 409 with a clear message.
2. `tickets` must be a whole JSON number >= 1 and <= seats available. Test 0, -1, 1.5, "2", missing, and too many. Seats must NOT change on failure.
3. Past events cannot be booked.
4. A successful booking stores user, event, tickets, total price (price at booking time x tickets), booking date/time and status confirmed. Test that a later price change does not alter old bookings.
5. Only the booking owner can cancel (an admin who is not the owner cannot), only before the event starts. Cancelling sets status cancelled and returns the seats. It cannot be cancelled twice.
6. No overselling: book inside a transaction with a conditional update (`seatsAvailable >= tickets`). Cancel with a conditional update (`status = confirmed`) so seats are returned once. Test concurrent requests for both.
7. `seats` for add-seats must be a whole number >= 1.
8. Delete: if the event has confirmed bookings, reject with 409 (only owners may cancel). Otherwise soft delete (set deletedAt) so booking records survive; deleted events are hidden and not bookable. Its code stays reserved.

## 6. Test setup
- Tests use a separate file database `file:./test.db`, created by `prisma db push --skip-generate` in global setup.
- Clear tables before each test; set `fileParallelism: false`.
- Create past events directly through Prisma in test helpers.
- Export the Express app from `app.ts` without listening; only `server.ts` listens.
- SQLite does not support Prisma `mode: "insensitive"`; do not use it.
- Cover auth, roles, every endpoint, every rule and error cases. Aim for at least 90% coverage of services, controllers and middleware.

## 7. Frontend requirements
- Register and login forms with validation and visible error messages
- Token persisted; protected routes; logout; redirect to login on 401
- Dashboard of all upcoming events
- Search and filters: name, venue, category, date range, price range, and a reset button
- "Book" button on each event, opening a ticket-count chooser that shows the total price; button disabled when sold out ("Sold out") or already started ("Started")
- "My Bookings" page with tickets, total, date, status; "Cancel" button only when status is confirmed and the event has not started
- Admin only: add, update and delete events, and add seats (with delete confirmation)
- Convert `datetime-local` values with `new Date(value).toISOString()`
- Visually appealing, responsive (mobile, tablet, desktop), with loading, empty, success and error states, and labelled inputs
- Tests: Book button disabled states, Cancel button visibility, login form, admin link hidden from normal users

## 8. Documentation
- Meaningful comments and clear names; follow SOLID without over-engineering.
- `.gitignore`: node_modules, .env, *.db, dist, coverage. NEVER ignore `prompts/`.
- `.env.example`: DATABASE_URL, JWT_SECRET, PORT, ADMIN_EMAIL, ADMIN_PASSWORD. The seed creates the admin from these and a few future events.
- `README.md`: project explanation; features; tech stack; prerequisites; exact backend and frontend setup and run commands; how to create the admin; how to run tests; API table; business rules and my assumptions (delete behaviour, paise storage); screenshots from `screenshots/`; link to TEST_REPORT.md; a section titled exactly "My AI Usage" listing tools used, how each was used, and a reflection (leave the reflection as a placeholder for me to write).
- `TEST_REPORT.md`: pasted real output of backend tests with coverage and frontend tests.

## 9. Phases
1. git init, folders, .gitignore, tooling, one health test
2. Auth (register, login, JWT, roles)
3. Events create, list, update, delete
4. Search
5. Booking and add-seats
6. My bookings and cancel
7. Seed script
8. Frontend pages, then frontend tests
9. README, TEST_REPORT.md
10. Final check: delete node_modules and databases, follow the README from zero, run all tests, `tsc --noEmit`, frontend build. Then print a table mapping every requirement above to the file and test that proves it, and fix any gap.

Start with phase 1 now.