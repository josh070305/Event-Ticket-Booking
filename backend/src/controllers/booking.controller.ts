import { Request, Response, NextFunction } from 'express';
import { parseIdParam } from './event.controller';
import {
  bookTickets,
  cancelBooking,
  listUserBookings,
} from '../services/booking.service';
import { bookEventSchema } from '../validation/schemas';

export async function bookEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const eventId = parseIdParam(req.params.id);
    const { tickets } = bookEventSchema.parse(req.body);
    const booking = await bookTickets(req.user!.id, eventId, tickets);
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
}

export async function getMyBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bookings = await listUserBookings(req.user!.id);
    res.status(200).json({ bookings });
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bookingId = parseIdParam(req.params.id);
    const booking = await cancelBooking(req.user!.id, bookingId);
    res.status(200).json({ booking });
  } catch (err) {
    next(err);
  }
}
