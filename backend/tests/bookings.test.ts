import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';
import { prisma } from '../src/db/prisma';
import {
  createTestAdmin,
  createTestBooking,
  createTestEvent,
  createTestUser,
} from './helpers';

describe('Booking and Add-Seats API', () => {
  describe('POST /api/events/:id/book', () => {
    it('requires authentication', async () => {
      const event = await createTestEvent();
      const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });

    it('books tickets, deducts seats, stores booking snapshot price, and preserves old booking price on event price change', async () => {
      const { user, token } = await createTestUser();
      const { token: adminToken } = await createTestAdmin();
      const event = await createTestEvent({
        priceInPaise: 25050, // Rs 250.50
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toEqual({
        id: expect.any(Number),
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        totalPrice: 751.5,
        bookedAt: expect.any(String),
        status: 'confirmed',
      });

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Admin changes event price later
      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 999 });
      expect(updateRes.status).toBe(200);

      // Existing booking total price must remain Rs 751.50 (75150 paise)
      const storedBooking = await prisma.booking.findUnique({
        where: { id: res.body.booking.id },
      });
      expect(storedBooking?.totalPriceInPaise).toBe(75150);
    });

    it('rejects invalid tickets (0, -1, 1.5, "2", missing) with 400 and leaves seats unchanged', async () => {
      const { token } = await createTestUser();
      const event = await createTestEvent({ seatsAvailable: 10 });

      const invalidPayloads = [
        { tickets: 0 },
        { tickets: -1 },
        { tickets: 1.5 },
        { tickets: '2' },
        {},
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send(payload);
        expect(res.status).toBe(400);
        expect(res.body).toEqual({ error: { message: expect.any(String) } });
      }

      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored?.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than available seats with 409 and leaves seats unchanged', async () => {
      const { token } = await createTestUser();
      const event = await createTestEvent({ seatsAvailable: 4 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });

      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored?.seatsAvailable).toBe(4);
    });

    it('rejects booking a past event with 409', async () => {
      const { token } = await createTestUser();
      const pastEvent = await createTestEvent({
        dateTime: new Date(Date.now() - 3600_000),
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });

    it('rejects booking a deleted or non-existent event with 404', async () => {
      const { token } = await createTestUser();
      const deleted = await createTestEvent({ deletedAt: new Date(), seatsAvailable: 10 });

      const deletedRes = await request(app)
        .post(`/api/events/${deleted.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });
      expect(deletedRes.status).toBe(404);

      const missingRes = await request(app)
        .post('/api/events/99999/book')
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });
      expect(missingRes.status).toBe(404);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const { token: token1 } = await createTestUser();
      const { token: token2 } = await createTestUser();
      const event = await createTestEvent({ seatsAvailable: 8 });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token1}`)
          .send({ tickets: 6 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token2}`)
          .send({ tickets: 6 }),
      ]);

      const statuses = [res1.status, res2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored?.seatsAvailable).toBe(2);

      const bookings = await prisma.booking.findMany({ where: { eventId: event.id } });
      expect(bookings).toHaveLength(1);
      expect(bookings[0].tickets).toBe(6);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('requires admin role (401 unauthenticated, 403 non-admin)', async () => {
      const { token: userToken } = await createTestUser();
      const event = await createTestEvent();

      const unauth = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .send({ seats: 10 });
      expect(unauth.status).toBe(401);

      const forbidden = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });
      expect(forbidden.status).toBe(403);
    });

    it('allows admin to add seats and rejects invalid seat counts (0, -1, 1.5, "5", missing)', async () => {
      const { token } = await createTestAdmin();
      const event = await createTestEvent({ seatsAvailable: 20 });

      const invalidPayloads = [
        { seats: 0 },
        { seats: -1 },
        { seats: 1.5 },
        { seats: '5' },
        {},
      ];
      for (const payload of invalidPayloads) {
        const badRes = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${token}`)
          .send(payload);
        expect(badRes.status).toBe(400);
      }

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ seats: 30 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(50);
    });

    it('returns 404 when adding seats to missing or soft-deleted event', async () => {
      const { token } = await createTestAdmin();
      const deleted = await createTestEvent({ deletedAt: new Date() });

      const missingRes = await request(app)
        .post('/api/events/99999/add-seats')
        .set('Authorization', `Bearer ${token}`)
        .send({ seats: 10 });
      expect(missingRes.status).toBe(404);

      const deletedRes = await request(app)
        .post(`/api/events/${deleted.id}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ seats: 10 });
      expect(deletedRes.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('requires authentication', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });

    it('returns only the authenticated user bookings with event details', async () => {
      const { user: user1, token: token1 } = await createTestUser();
      const { user: user2 } = await createTestUser();
      const event1 = await createTestEvent({
        code: 'MINE-1',
        name: 'My Concert',
        venue: 'Hall A',
        priceInPaise: 30000,
      });
      const event2 = await createTestEvent({
        code: 'OTHER-1',
        name: 'Other Concert',
      });

      const booking1 = await createTestBooking({
        userId: user1.id,
        eventId: event1.id,
        tickets: 2,
        totalPriceInPaise: 60000,
      });
      await createTestBooking({
        userId: user2.id,
        eventId: event2.id,
        tickets: 1,
        totalPriceInPaise: 50000,
      });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token1}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toEqual({
        id: booking1.id,
        userId: user1.id,
        eventId: event1.id,
        tickets: 2,
        totalPrice: 600,
        bookedAt: expect.any(String),
        status: 'confirmed',
        event: {
          id: event1.id,
          code: 'MINE-1',
          name: 'My Concert',
          venue: 'Hall A',
          category: event1.category,
          dateTime: event1.dateTime.toISOString(),
          price: 300,
          seatsAvailable: event1.seatsAvailable,
        },
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('requires authentication and returns 400/404 for invalid or missing booking id', async () => {
      const { token } = await createTestUser();

      const unauth = await request(app).post('/api/bookings/1/cancel');
      expect(unauth.status).toBe(401);

      const badId = await request(app)
        .post('/api/bookings/abc/cancel')
        .set('Authorization', `Bearer ${token}`);
      expect(badId.status).toBe(400);

      const missing = await request(app)
        .post('/api/bookings/99999/cancel')
        .set('Authorization', `Bearer ${token}`);
      expect(missing.status).toBe(404);
    });

    it('cancels own confirmed booking before event starts and returns seats', async () => {
      const { user, token } = await createTestUser();
      const event = await createTestEvent({ seatsAvailable: 10 });
      const booking = await createTestBooking({
        userId: user.id,
        eventId: event.id,
        tickets: 4,
        totalPriceInPaise: 200000,
        status: 'confirmed',
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.booking.status).toBe('cancelled');

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(14);
    });

    it('forbids non-owner (including admin who is not owner) from cancelling with 403', async () => {
      const { user } = await createTestUser();
      const { token: otherUserToken } = await createTestUser();
      const { token: adminToken } = await createTestAdmin();
      const event = await createTestEvent({ seatsAvailable: 10 });
      const booking = await createTestBooking({
        userId: user.id,
        eventId: event.id,
        tickets: 2,
      });

      const otherRes = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(otherRes.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(403);

      const unchanged = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchanged?.seatsAvailable).toBe(10);
    });

    it('rejects cancelling after the event has started with 409', async () => {
      const { user, token } = await createTestUser();
      const pastEvent = await createTestEvent({
        dateTime: new Date(Date.now() - 3600_000),
        seatsAvailable: 10,
      });
      const booking = await createTestBooking({
        userId: user.id,
        eventId: pastEvent.id,
        tickets: 2,
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(409);
      const unchanged = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchanged?.seatsAvailable).toBe(10);
    });

    it('rejects cancelling an already cancelled booking with 409 and returns seats only once', async () => {
      const { user, token } = await createTestUser();
      const event = await createTestEvent({ seatsAvailable: 10 });
      const booking = await createTestBooking({
        userId: user.id,
        eventId: event.id,
        tickets: 3,
      });

      const first = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${token}`);
      expect(first.status).toBe(200);

      const second = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${token}`);
      expect(second.status).toBe(409);

      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored?.seatsAvailable).toBe(13);
    });

    it('returns seats only once under concurrent cancel requests', async () => {
      const { user, token } = await createTestUser();
      const event = await createTestEvent({ seatsAvailable: 10 });
      const booking = await createTestBooking({
        userId: user.id,
        eventId: event.id,
        tickets: 5,
      });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${booking.id}/cancel`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .post(`/api/bookings/${booking.id}/cancel`)
          .set('Authorization', `Bearer ${token}`),
      ]);

      const statuses = [res1.status, res2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([200, 409]);

      const storedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(storedEvent?.seatsAvailable).toBe(15);
    });
  });
});
