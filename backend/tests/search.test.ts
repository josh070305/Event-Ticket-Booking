import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';
import { createTestEvent, createTestUser } from './helpers';

describe('GET /api/events/search', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/events/search?name=rock');
    expect(res.status).toBe(401);
  });

  it('filters by name, venue, and category (combinable)', async () => {
    const { token } = await createTestUser();
    const now = Date.now();

    const match = await createTestEvent({
      code: 'SRCH-1',
      name: 'Indie Rock Night',
      venue: 'City Stadium',
      category: 'Music',
      dateTime: new Date(now + 48 * 3600_000),
      priceInPaise: 50000,
    });
    await createTestEvent({
      code: 'SRCH-2',
      name: 'Indie Rock Acoustic',
      venue: 'Small Club',
      category: 'Music',
      dateTime: new Date(now + 24 * 3600_000),
      priceInPaise: 50000,
    });
    await createTestEvent({
      code: 'SRCH-3',
      name: 'Comedy Jam',
      venue: 'City Stadium',
      category: 'Comedy',
      dateTime: new Date(now + 24 * 3600_000),
      priceInPaise: 50000,
    });

    const byName = await request(app)
      .get('/api/events/search?name=rock')
      .set('Authorization', `Bearer ${token}`);
    expect(byName.status).toBe(200);
    expect(byName.body.events).toHaveLength(2);
    // Soonest first
    expect(byName.body.events[0].code).toBe('SRCH-2');

    const byVenueAndCategory = await request(app)
      .get('/api/events/search?venue=stadium&category=music')
      .set('Authorization', `Bearer ${token}`);
    expect(byVenueAndCategory.status).toBe(200);
    expect(byVenueAndCategory.body.events).toHaveLength(1);
    expect(byVenueAndCategory.body.events[0].id).toBe(match.id);
  });

  it('filters by date range (from, to) and price range (minPrice, maxPrice)', async () => {
    const { token } = await createTestUser();
    const now = Date.now();

    const day1 = new Date(now + 24 * 3600_000);
    const day3 = new Date(now + 72 * 3600_000);
    const day6 = new Date(now + 144 * 3600_000);

    await createTestEvent({
      code: 'RNG-1',
      name: 'Cheap Early',
      dateTime: day1,
      priceInPaise: 10000, // Rs 100
    });
    const target = await createTestEvent({
      code: 'RNG-2',
      name: 'Mid Range',
      dateTime: day3,
      priceInPaise: 49950, // Rs 499.50
    });
    await createTestEvent({
      code: 'RNG-3',
      name: 'Expensive Late',
      dateTime: day6,
      priceInPaise: 200000, // Rs 2000
    });

    const fromIso = new Date(now + 48 * 3600_000).toISOString();
    const toIso = new Date(now + 96 * 3600_000).toISOString();

    const res = await request(app)
      .get(
        `/api/events/search?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}&minPrice=200&maxPrice=600`
      )
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].id).toBe(target.id);
  });

  it('excludes past events even if matching query and excludes soft-deleted events', async () => {
    const { token } = await createTestUser();
    const now = Date.now();

    await createTestEvent({
      code: 'PAST-SRCH',
      name: 'Jazz Festival',
      dateTime: new Date(now - 3600_000),
    });
    await createTestEvent({
      code: 'DEL-SRCH',
      name: 'Jazz Festival Deleted',
      dateTime: new Date(now + 3600_000),
      deletedAt: new Date(),
    });
    const future = await createTestEvent({
      code: 'FUT-SRCH',
      name: 'Jazz Festival Live',
      dateTime: new Date(now + 7200_000),
    });

    const pastFrom = new Date(now - 7200_000).toISOString();
    const res = await request(app)
      .get(`/api/events/search?name=Jazz&from=${encodeURIComponent(pastFrom)}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].id).toBe(future.id);
  });

  it('returns 400 on invalid search query parameters', async () => {
    const { token } = await createTestUser();

    const badMinPrice = await request(app)
      .get('/api/events/search?minPrice=abc')
      .set('Authorization', `Bearer ${token}`);
    expect(badMinPrice.status).toBe(400);

    const badDate = await request(app)
      .get('/api/events/search?from=not-a-date')
      .set('Authorization', `Bearer ${token}`);
    expect(badDate.status).toBe(400);

    const negativePrice = await request(app)
      .get('/api/events/search?maxPrice=-10')
      .set('Authorization', `Bearer ${token}`);
    expect(negativePrice.status).toBe(400);
  });
});
