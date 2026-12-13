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

export async function createTestEvent(overrides?: {
  code?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  priceInPaise?: number;
  seatsAvailable?: number;
  deletedAt?: Date | null;
}) {
  const uniqueSuffix = Math.floor(Math.random() * 1_000_000);
  return prisma.event.create({
    data: {
      code: overrides?.code ?? `EVT-${Date.now()}-${uniqueSuffix}`,
      name: overrides?.name ?? 'Sample Concert',
      venue: overrides?.venue ?? 'Main Arena',
      category: overrides?.category ?? 'Music',
      dateTime: overrides?.dateTime ?? new Date(Date.now() + 24 * 60 * 60 * 1000),
      priceInPaise: overrides?.priceInPaise ?? 50000,
      seatsAvailable: overrides?.seatsAvailable ?? 100,
      deletedAt: overrides?.deletedAt ?? null,
    },
  });
}

export async function createTestBooking(params: {
  userId: number;
  eventId: number;
  tickets?: number;
  totalPriceInPaise?: number;
  status?: 'confirmed' | 'cancelled';
}) {
  return prisma.booking.create({
    data: {
      userId: params.userId,
      eventId: params.eventId,
      tickets: params.tickets ?? 2,
      totalPriceInPaise: params.totalPriceInPaise ?? 100000,
      status: params.status ?? 'confirmed',
    },
  });
}
