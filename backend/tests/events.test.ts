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

describe('Events CRUD API', () => {
  describe('Authentication & Authorization', () => {
    it('rejects unauthenticated requests to all event endpoints with 401', async () => {
      const listRes = await request(app).get('/api/events');
      const createRes = await request(app).post('/api/events').send({});
      const updateRes = await request(app).put('/api/events/1').send({});
      const deleteRes = await request(app).delete('/api/events/1');

      expect(listRes.status).toBe(401);
      expect(createRes.status).toBe(401);
      expect(updateRes.status).toBe(401);
      expect(deleteRes.status).toBe(401);
    });

    it('rejects non-admin users on create, update, and delete with 403', async () => {
      const { token } = await createTestUser();
      const event = await createTestEvent();

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          code: 'EVT-001',
          name: 'Rock Show',
          venue: 'Arena',
          category: 'Music',
          dateTime: new Date(Date.now() + 86400_000).toISOString(),
          price: 499.5,
          seatsAvailable: 50,
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event and stores price in integer paise', async () => {
      const { token } = await createTestAdmin();
      const dateTime = new Date(Date.now() + 48 * 3600_000).toISOString();

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          code: 'ROCK-101',
          name: 'Rock Night',
          venue: 'City Stadium',
          category: 'Music',
          dateTime,
          price: 499.75,
          seatsAvailable: 120,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toEqual({
        id: expect.any(Number),
        code: 'ROCK-101',
        name: 'Rock Night',
        venue: 'City Stadium',
        category: 'Music',
        dateTime,
        price: 499.75,
        seatsAvailable: 120,
      });

      const stored = await prisma.event.findUnique({ where: { code: 'ROCK-101' } });
      expect(stored?.priceInPaise).toBe(49975);
    });

    it('rejects duplicate event code with 409', async () => {
      const { token } = await createTestAdmin();
      await createTestEvent({ code: 'DUP-01' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          code: 'DUP-01',
          name: 'Another Event',
          venue: 'Hall B',
          category: 'Comedy',
          dateTime: new Date(Date.now() + 86400_000).toISOString(),
          price: 200,
          seatsAvailable: 30,
        });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });

    it('rejects invalid event fields with 400', async () => {
      const { token } = await createTestAdmin();

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          code: '',
          name: 'Bad Event',
          venue: 'Arena',
          category: 'Music',
          dateTime: 'not-a-date',
          price: -10,
          seatsAvailable: 1.5,
        });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming non-deleted events sorted soonest first', async () => {
      const { token } = await createTestUser();
      const now = Date.now();

      await createTestEvent({
        code: 'PAST-1',
        name: 'Past Show',
        dateTime: new Date(now - 3600_000),
      });
      await createTestEvent({
        code: 'DEL-1',
        name: 'Deleted Show',
        dateTime: new Date(now + 3600_000),
        deletedAt: new Date(),
      });
      const later = await createTestEvent({
        code: 'FUT-2',
        name: 'Later Show',
        dateTime: new Date(now + 72 * 3600_000),
        priceInPaise: 15000,
      });
      const sooner = await createTestEvent({
        code: 'FUT-1',
        name: 'Sooner Show',
        dateTime: new Date(now + 24 * 3600_000),
        priceInPaise: 25050,
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { id: number }) => e.id)).toEqual([sooner.id, later.id]);
      expect(res.body.events[0].price).toBe(250.5);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates event details and allows keeping the same code', async () => {
      const { token } = await createTestAdmin();
      const event = await createTestEvent({ code: 'UPD-1', name: 'Old Name', priceInPaise: 10000 });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          code: 'UPD-1',
          name: 'New Name',
          price: 350.25,
          seatsAvailable: 75,
        });

      expect(res.status).toBe(200);
      expect(res.body.event.name).toBe('New Name');
      expect(res.body.event.price).toBe(350.25);
      expect(res.body.event.seatsAvailable).toBe(75);
    });

    it('rejects updating event with another event existing code with 409', async () => {
      const { token } = await createTestAdmin();
      await createTestEvent({ code: 'TAKEN-1' });
      const target = await createTestEvent({ code: 'ORIG-2' });

      const res = await request(app)
        .put(`/api/events/${target.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ code: 'TAKEN-1' });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });

    it('returns 404 when updating non-existent or deleted event, and 400 for invalid id', async () => {
      const { token } = await createTestAdmin();
      const deleted = await createTestEvent({ code: 'GONE-1', deletedAt: new Date() });

      const invalidIdRes = await request(app)
        .put('/api/events/abc')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'X' });
      expect(invalidIdRes.status).toBe(400);

      const missingRes = await request(app)
        .put('/api/events/99999')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'X' });
      expect(missingRes.status).toBe(404);

      const deletedRes = await request(app)
        .put(`/api/events/${deleted.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'X' });
      expect(deletedRes.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('rejects deletion with 409 if event has confirmed bookings', async () => {
      const { token } = await createTestAdmin();
      const { user } = await createTestUser();
      const event = await createTestEvent({ code: 'CONF-1' });
      await createTestBooking({ userId: user.id, eventId: event.id, status: 'confirmed' });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });

      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored?.deletedAt).toBeNull();
    });

    it('soft deletes event with no confirmed bookings, keeps cancelled booking records, and keeps code reserved', async () => {
      const { token: adminToken } = await createTestAdmin();
      const { user, token: userToken } = await createTestUser();
      const event = await createTestEvent({ code: 'SOFT-1' });
      const cancelledBooking = await createTestBooking({
        userId: user.id,
        eventId: event.id,
        status: 'cancelled',
      });

      const delRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      // Booking record survives
      const survivingBooking = await prisma.booking.findUnique({
        where: { id: cancelledBooking.id },
      });
      expect(survivingBooking).not.toBeNull();

      // Event is hidden from upcoming list
      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.events).toHaveLength(0);

      // Deleted event code remains reserved
      const reuseCodeRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'SOFT-1',
          name: 'Reused Code Show',
          venue: 'Arena',
          category: 'Music',
          dateTime: new Date(Date.now() + 86400_000).toISOString(),
          price: 100,
          seatsAvailable: 10,
        });
      expect(reuseCodeRes.status).toBe(409);
    });

    it('returns 404 when deleting a non-existent or already deleted event', async () => {
      const { token } = await createTestAdmin();
      const deleted = await createTestEvent({ code: 'SOFT-2', deletedAt: new Date() });

      const missingRes = await request(app)
        .delete('/api/events/99999')
        .set('Authorization', `Bearer ${token}`);
      expect(missingRes.status).toBe(404);

      const deletedRes = await request(app)
        .delete(`/api/events/${deleted.id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(deletedRes.status).toBe(404);
    });
  });
});
