import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app';
import { env } from '../src/config/env';
import { prisma } from '../src/db/prisma';
import { authenticate } from '../src/middleware/authenticate';
import { errorHandler } from '../src/middleware/errorHandler';
import { requireAdmin } from '../src/middleware/requireAdmin';
import bcrypt from 'bcryptjs';

function createMiddlewareTestApp() {
  const testApp = express();
  testApp.get('/protected', authenticate, (req, res) => {
    res.json({ user: req.user });
  });
  testApp.get('/admin-only', authenticate, requireAdmin, (req, res) => {
    res.json({ ok: true, user: req.user });
  });
  testApp.use(errorHandler);
  return testApp;
}

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('registers a new user with role USER and returns token and safe user fields', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('ignores any role sent in body and always creates role USER', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'password123',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');

      const stored = await prisma.user.findUnique({ where: { email: 'bob@example.com' } });
      expect(stored?.role).toBe('USER');
    });

    it('rejects duplicate email with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'alice@example.com',
        password: 'password456',
      });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });

    it('rejects password shorter than 8 characters with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Short',
        email: 'short@example.com',
        password: '1234567',
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });

    it('rejects invalid email or missing name with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: 'password123',
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns token and user details', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'charlie@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(Number),
        name: 'Charlie',
        email: 'charlie@example.com',
        role: 'USER',
      });
    });

    it('rejects wrong password with 401', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'charlie@example.com',
        password: 'wrongpassword',
      });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });

    it('rejects unknown email with 401', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });

    it('rejects invalid login input with 400', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bad-email',
      });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });
  });

  describe('authenticate and requireAdmin middleware', () => {
    it('rejects requests without Authorization header with 401', async () => {
      const testApp = createMiddlewareTestApp();
      const res = await request(testApp).get('/protected');

      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });

    it('rejects malformed or invalid Bearer tokens with 401', async () => {
      const testApp = createMiddlewareTestApp();

      const missingBearer = await request(testApp)
        .get('/protected')
        .set('Authorization', 'Token abc');
      expect(missingBearer.status).toBe(401);

      const badJwt = await request(testApp)
        .get('/protected')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badJwt.status).toBe(401);

      const emptyBearer = await request(testApp)
        .get('/protected')
        .set('Authorization', 'Bearer    ');
      expect(emptyBearer.status).toBe(401);

      const incompletePayloadToken = jwt.sign({ email: 'x@example.com' }, env.jwtSecret);
      const incompleteJwt = await request(testApp)
        .get('/protected')
        .set('Authorization', `Bearer ${incompletePayloadToken}`);
      expect(incompleteJwt.status).toBe(401);
    });

    it('returns 400 on malformed JSON and 500 on unexpected errors in errorHandler', async () => {
      const testApp = express();
      testApp.use(express.json());
      testApp.post('/echo', (req, res) => res.json(req.body));
      testApp.get('/boom', () => {
        throw new Error('Unexpected failure');
      });
      testApp.use(errorHandler);

      const badJson = await request(testApp)
        .post('/echo')
        .set('Content-Type', 'application/json')
        .send('{"broken":');
      expect(badJson.status).toBe(400);
      expect(badJson.body).toEqual({ error: { message: 'Invalid JSON payload' } });

      const boom = await request(testApp).get('/boom');
      expect(boom.status).toBe(500);
      expect(boom.body).toEqual({ error: { message: 'Internal server error' } });
    });

    it('allows requests with a valid JWT and attaches user', async () => {
      const testApp = createMiddlewareTestApp();
      const token = jwt.sign(
        { id: 1, email: 'user@example.com', role: 'USER' },
        env.jwtSecret,
        { expiresIn: '1h' }
      );

      const res = await request(testApp)
        .get('/protected')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toEqual({
        id: 1,
        email: 'user@example.com',
        role: 'USER',
      });
    });

    it('forbids non-admin user from admin route with 403', async () => {
      const testApp = createMiddlewareTestApp();
      const token = jwt.sign(
        { id: 2, email: 'user@example.com', role: 'USER' },
        env.jwtSecret,
        { expiresIn: '1h' }
      );

      const res = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
      expect(res.body).toEqual({ error: { message: expect.any(String) } });
    });

    it('allows admin user through requireAdmin middleware', async () => {
      const testApp = createMiddlewareTestApp();
      const passwordHash = await bcrypt.hash('adminpass123', 10);
      const admin = await prisma.user.create({
        data: {
          name: 'Admin',
          email: 'admin@example.com',
          passwordHash,
          role: 'ADMIN',
        },
      });
      const token = jwt.sign(
        { id: admin.id, email: admin.email, role: admin.role },
        env.jwtSecret,
        { expiresIn: '1h' }
      );

      const res = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.ok).toBe(true);
    });
  });
});
