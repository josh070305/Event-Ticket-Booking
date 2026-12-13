import { afterAll, beforeEach } from 'vitest';
import { prisma } from '../src/db/prisma';

beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
