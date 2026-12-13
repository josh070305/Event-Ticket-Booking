import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function futureDate(daysFromNow: number, hour = 19): Date {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPassword123!';

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      passwordHash,
      role: 'ADMIN',
    },
    create: {
      name: 'Event Admin',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    },
  });

  const sampleEvents = [
    {
      code: 'MUS-2026-01',
      name: 'Indie Rock Live Night',
      venue: 'Phoenix Arena, Bengaluru',
      category: 'Music',
      dateTime: futureDate(5, 19),
      priceInPaise: 79900,
      seatsAvailable: 120,
    },
    {
      code: 'TECH-2026-02',
      name: 'Full-Stack & AI Summit',
      venue: 'Convention Center, Hyderabad',
      category: 'Tech',
      dateTime: futureDate(10, 10),
      priceInPaise: 149950,
      seatsAvailable: 80,
    },
    {
      code: 'COM-2026-03',
      name: 'Weekend Standup Special',
      venue: 'Laugh Club, Mumbai',
      category: 'Comedy',
      dateTime: futureDate(14, 20),
      priceInPaise: 49900,
      seatsAvailable: 45,
    },
    {
      code: 'SPT-2026-04',
      name: 'City Premier T20 Clash',
      venue: 'Chinnaswamy Stadium, Bengaluru',
      category: 'Sports',
      dateTime: futureDate(20, 18),
      priceInPaise: 120000,
      seatsAvailable: 200,
    },
    {
      code: 'ART-2026-05',
      name: 'Contemporary Theatre Showcase',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'Theatre',
      dateTime: futureDate(25, 19),
      priceInPaise: 35000,
      seatsAvailable: 60,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { code: event.code },
      update: {},
      create: event,
    });
  }

  console.log(`Seeded admin (${adminEmail}) and ${sampleEvents.length} upcoming events.`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
