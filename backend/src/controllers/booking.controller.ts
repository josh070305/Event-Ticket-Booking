import { Request, Response, NextFunction } from 'express';
import { parseIdParam } from './event.controller';
import { bookTickets } from '../services/booking.service';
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
