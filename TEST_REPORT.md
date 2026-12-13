# Test Report — Event Ticket Booking System

Generated from real test runs of the backend and frontend suites.

## 1. Backend Tests & Coverage (`cd backend && npm run test:coverage`)

```text
> event-ticket-booking-backend@1.0.0 test:coverage
> vitest run --coverage


 RUN  v3.2.7 J:/assesement/backend
      Coverage enabled with v8

Environment variables loaded from .env
Prisma schema loaded from prisma\schema.prisma
Datasource "db": SQLite database "test.db" at "file:./test.db"

The database is already in sync with the Prisma schema.

 ✓ tests/bookings.test.ts (18 tests) 2243ms
 ✓ tests/events.test.ts (12 tests) 1372ms
 ✓ tests/auth.test.ts (15 tests) 844ms
 ✓ tests/search.test.ts (5 tests) 636ms
 ✓ tests/health.test.ts (1 test) 108ms

 Test Files  5 passed (5)
      Tests  51 passed (51)
   Start at  14:03:17
   Duration  14.71s (transform 279ms, setup 361ms, collect 2.96s, tests 5.20s, environment 2ms, prepare 760ms)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |    97.7 |    87.89 |     100 |    97.7 |                   
 src               |     100 |      100 |     100 |     100 |                   
  app.ts           |     100 |      100 |     100 |     100 |                   
 src/config        |     100 |        0 |     100 |     100 |                   
  env.ts           |     100 |        0 |     100 |     100 | 6-10              
 src/controllers   |   97.35 |    94.28 |     100 |   97.35 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  ...controller.ts |   95.23 |     87.5 |     100 |   95.23 | 34-35             
  ...controller.ts |   97.75 |    95.23 |     100 |   97.75 | 35-36             
 src/errors        |     100 |      100 |     100 |     100 |                   
  AppError.ts      |     100 |      100 |     100 |     100 |                   
 src/middleware    |   95.08 |    96.15 |     100 |   95.08 |                   
  authenticate.ts  |      90 |    91.66 |     100 |      90 | 32-34             
  errorHandler.ts  |     100 |      100 |     100 |     100 |                   
  requireAdmin.ts  |     100 |      100 |     100 |     100 |                   
 src/routes        |     100 |      100 |     100 |     100 |                   
  auth.routes.ts   |     100 |      100 |     100 |     100 |                   
  ...ing.routes.ts |     100 |      100 |     100 |     100 |                   
  event.routes.ts  |     100 |      100 |     100 |     100 |                   
 src/services      |   97.23 |    87.17 |     100 |   97.23 |                   
  auth.service.ts  |     100 |      100 |     100 |     100 |                   
  ...ng.service.ts |   93.75 |    77.41 |     100 |   93.75 | 49-50,52-55,57-58 
  event.service.ts |    99.3 |     92.1 |     100 |    99.3 | 170               
 src/validation    |     100 |       90 |     100 |     100 |                   
  schemas.ts       |     100 |       90 |     100 |     100 | 60                
-------------------|---------|----------|---------|---------|-------------------
```

## 2. Frontend Tests (`cd frontend && npm test`)

```text
> event-ticket-booking-frontend@1.0.0 test
> vitest run


 RUN  v3.2.7 J:/assesement/frontend

 ✓ src/test/Navbar.test.tsx (2 tests) 207ms
 ✓ src/test/MyBookings.test.tsx (1 test) 292ms
 ✓ src/test/EventCard.test.tsx (4 tests) 462ms
 ✓ src/test/Admin.test.tsx (1 test) 437ms
 ✓ src/test/Login.test.tsx (3 tests) 1758ms

 Test Files  5 passed (5)
      Tests  11 passed (11)
   Start at  14:03:34
   Duration  5.98s (transform 359ms, setup 3.54s, collect 1.66s, tests 3.16s, environment 11.79s, prepare 1.24s)
```
