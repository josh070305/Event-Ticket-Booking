import { Booking, Prisma } from '@prisma/client';
import { prisma } from '../db/prisma';
import { AppError } from '../errors/AppError';
import { EventDTO, formatEvent } from './event.service';

export interface BookingDTO {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
}

export interface BookingWithEventDTO extends BookingDTO {
  event: EventDTO;
}

export function formatBooking(booking: Booking): BookingDTO {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: booking.totalPriceInPaise / 100,
    bookedAt: booking.bookedAt.toISOString(),
    status: booking.status,
  };
}

/**
 * Retry SQLite transient write-lock conflicts cleanly across concurrent transactions.
 */
export async function runTransactionWithRetry<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  attempts = 5
): Promise<T> {
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await prisma.$transaction(fn);
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }
      const message = err instanceof Error ? err.message : '';
      const isLockConflict =
        message.includes('SQLITE_BUSY') ||
        message.includes('database is locked') ||
        message.includes('Transaction failed due to a write conflict');
      if (!isLockConflict || i === attempts - 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 25 * (i + 1)));
    }
  }
  throw new AppError('Could not complete transaction', 409);
}

/**
 * Book tickets inside a transaction using a conditional seat decrement to prevent overselling.
 */
export async function bookTickets(
  userId: number,
  eventId: number,
  tickets: number
): Promise<BookingDTO> {
  return runTransactionWithRetry(async (tx) => {
    const now = new Date();

    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        deletedAt: null,
        dateTime: { gt: now },
        seatsAvailable: { gte: tickets },
      },
      data: {
        seatsAvailable: { decrement: tickets },
      },
    });

    if (updated.count === 0) {
      const existing = await tx.event.findUnique({ where: { id: eventId } });
      if (!existing || existing.deletedAt !== null) {
        throw new AppError('Event not found', 404);
      }
      if (existing.dateTime <= now) {
        throw new AppError('Cannot book a past event', 409);
      }
      throw new AppError('Not enough seats available', 409);
    }

    const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPriceInPaise: event.priceInPaise * tickets,
        status: 'confirmed',
      },
    });

    return formatBooking(booking);
  });
}

/**
 * List all bookings belonging to the authenticated user with event details.
 */
export async function listUserBookings(userId: number): Promise<BookingWithEventDTO[]> {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });

  return bookings.map((booking) => ({
    ...formatBooking(booking),
    event: formatEvent(booking.event),
  }));
}

/**
 * Cancel a confirmed booking owned by the user before the event starts and return seats once.
 */
export async function cancelBooking(userId: number, bookingId: number): Promise<BookingDTO> {
  return runTransactionWithRetry(async (tx) => {
    const existing = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!existing) {
      throw new AppError('Booking not found', 404);
    }

    if (existing.userId !== userId) {
      throw new AppError('You can only cancel your own booking', 403);
    }

    if (existing.event.dateTime <= new Date()) {
      throw new AppError('Cannot cancel booking after the event has started', 409);
    }

    const updated = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: 'confirmed',
      },
      data: {
        status: 'cancelled',
      },
    });

    if (updated.count === 0) {
      throw new AppError('Booking is already cancelled', 409);
    }

    await tx.event.update({
      where: { id: existing.eventId },
      data: {
        seatsAvailable: { increment: existing.tickets },
      },
    });

    const cancelled = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
    return formatBooking(cancelled);
  });
}
