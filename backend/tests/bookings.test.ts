import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';
import { prisma } from '../src/db/prisma';
import { createTestAdmin, createTestEvent, createTestUser } from './helpers';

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
});
