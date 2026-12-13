import { afterAll, beforeEach } from 'vitest';
import { prisma } from '../src/db/prisma';

beforeEach(async () => {
  // Tables will be cleared here once models are added in subsequent phases.
});

afterAll(async () => {
  await prisma.$disconnect();
});
