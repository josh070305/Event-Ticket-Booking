import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../src/config/env';
import { prisma } from '../src/db/prisma';

export async function createTestUser(overrides?: {
  name?: string;
  email?: string;
  password?: string;
  role?: 'USER' | 'ADMIN';
}) {
  const passwordHash = await bcrypt.hash(overrides?.password ?? 'password123', 10);
  const user = await prisma.user.create({
    data: {
      name: overrides?.name ?? 'Test User',
      email: (overrides?.email ?? `user-${Date.now()}-${Math.random()}@example.com`).toLowerCase(),
      passwordHash,
      role: overrides?.role ?? 'USER',
    },
  });

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: '24h' }
  );

  return { user, token };
}

export async function createTestAdmin(overrides?: {
  name?: string;
  email?: string;
  password?: string;
}) {
  return createTestUser({
    name: overrides?.name ?? 'Admin User',
    email: overrides?.email ?? `admin-${Date.now()}-${Math.random()}@example.com`,
    password: overrides?.password ?? 'adminpass123',
    role: 'ADMIN',
  });
}
