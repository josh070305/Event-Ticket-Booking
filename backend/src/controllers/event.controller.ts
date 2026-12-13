import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchUpcomingEvents,
  updateEvent,
} from '../services/event.service';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validation/schemas';

export function parseIdParam(rawId: string): number {
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new AppError('Invalid event ID', 400);
  }
  return parsed;
}

export async function listEvents(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const events = await listUpcomingEvents();
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

export async function createEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = createEventSchema.parse(req.body);
    const event = await createEvent(input);
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function updateEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseIdParam(req.params.id);
    const input = updateEventSchema.parse(req.body);
    const event = await updateEvent(id, input);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function deleteEventHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseIdParam(req.params.id);
    await deleteEvent(id);
    res.status(200).json({ message: 'Event deleted' });
  } catch (err) {
    next(err);
  }
}

export async function searchEventsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filters = searchEventsSchema.parse(req.query);
    const events = await searchUpcomingEvents(filters);
    res.status(200).json({ events });
  } catch (err) {
    next(err);
  }
}

export async function addSeatsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = parseIdParam(req.params.id);
    const { seats } = addSeatsSchema.parse(req.body);
    const event = await addEventSeats(id, seats);
    res.status(200).json({ event });
  } catch (err) {
    next(err);
  }
}
