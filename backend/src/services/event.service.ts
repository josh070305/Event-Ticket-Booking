import { Event, Prisma } from '@prisma/client';
import { prisma } from '../db/prisma';
import { AppError } from '../errors/AppError';

export interface EventDTO {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

export function formatEvent(event: Event): EventDTO {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime.toISOString(),
    price: event.priceInPaise / 100,
    seatsAvailable: event.seatsAvailable,
  };
}

/**
 * List all upcoming non-deleted events ordered soonest first.
 */
export async function listUpcomingEvents(): Promise<EventDTO[]> {
  const events = await prisma.event.findMany({
    where: {
      deletedAt: null,
      dateTime: { gt: new Date() },
    },
    orderBy: { dateTime: 'asc' },
  });
  return events.map(formatEvent);
}

/**
 * Create a new event, enforcing unique event code across active and deleted events.
 */
export async function createEvent(input: {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}): Promise<EventDTO> {
  const existing = await prisma.event.findUnique({ where: { code: input.code } });
  if (existing) {
    throw new AppError(`Event code "${input.code}" is already in use`, 409);
  }

  const created = await prisma.event.create({
    data: {
      code: input.code,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: new Date(input.dateTime),
      priceInPaise: Math.round(input.price * 100),
      seatsAvailable: input.seatsAvailable,
    },
  });

  return formatEvent(created);
}

/**
 * Update an existing active event, preserving code uniqueness.
 */
export async function updateEvent(
  id: number,
  input: Partial<{
    code: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    price: number;
    seatsAvailable: number;
  }>
): Promise<EventDTO> {
  const existing = await prisma.event.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    throw new AppError('Event not found', 404);
  }

  if (input.code && input.code !== existing.code) {
    const duplicate = await prisma.event.findUnique({ where: { code: input.code } });
    if (duplicate) {
      throw new AppError(`Event code "${input.code}" is already in use`, 409);
    }
  }

  const updated = await prisma.event.update({
    where: { id },
    data: {
      code: input.code,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime ? new Date(input.dateTime) : undefined,
      priceInPaise: input.price !== undefined ? Math.round(input.price * 100) : undefined,
      seatsAvailable: input.seatsAvailable,
    },
  });

  return formatEvent(updated);
}

/**
 * Soft-delete an event unless it has confirmed bookings.
 */
export async function deleteEvent(id: number): Promise<void> {
  const existing = await prisma.event.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    throw new AppError('Event not found', 404);
  }

  const confirmedCount = await prisma.booking.count({
    where: { eventId: id, status: 'confirmed' },
  });
  if (confirmedCount > 0) {
    throw new AppError('Cannot delete event with confirmed bookings', 409);
  }

  await prisma.event.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}

export interface SearchEventFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Search upcoming non-deleted events using combinable filters, ordered soonest first.
 */
export async function searchUpcomingEvents(filters: SearchEventFilters): Promise<EventDTO[]> {
  const now = new Date();
  const dateFilter: Prisma.DateTimeFilter = { gt: now };

  if (filters.from) {
    const fromDate = new Date(filters.from);
    if (fromDate > now) {
      dateFilter.gte = fromDate;
    }
  }

  if (filters.to) {
    const toDate = /^\d{4}-\d{2}-\d{2}$/.test(filters.to)
      ? new Date(`${filters.to}T23:59:59.999Z`)
      : new Date(filters.to);
    dateFilter.lte = toDate;
  }

  const priceFilter: Prisma.IntFilter = {};
  if (filters.minPrice !== undefined) {
    priceFilter.gte = Math.round(filters.minPrice * 100);
  }
  if (filters.maxPrice !== undefined) {
    priceFilter.lte = Math.round(filters.maxPrice * 100);
  }

  const where: Prisma.EventWhereInput = {
    deletedAt: null,
    dateTime: dateFilter,
    ...(filters.name ? { name: { contains: filters.name } } : {}),
    ...(filters.venue ? { venue: { contains: filters.venue } } : {}),
    ...(filters.category ? { category: { contains: filters.category } } : {}),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? { priceInPaise: priceFilter }
      : {}),
  };

  const events = await prisma.event.findMany({
    where,
    orderBy: { dateTime: 'asc' },
  });

  return events.map(formatEvent);
}

/**
 * Increase available seats for an active event.
 */
export async function addEventSeats(id: number, seats: number): Promise<EventDTO> {
  const existing = await prisma.event.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    throw new AppError('Event not found', 404);
  }

  const updated = await prisma.event.update({
    where: { id },
    data: {
      seatsAvailable: { increment: seats },
    },
  });

  return formatEvent(updated);
}
