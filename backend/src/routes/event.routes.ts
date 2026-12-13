import { Router } from 'express';
import {
  addSeatsHandler,
  createEventHandler,
  deleteEventHandler,
  listEvents,
  searchEventsHandler,
  updateEventHandler,
} from '../controllers/event.controller';
import { bookEventHandler } from '../controllers/booking.controller';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';

const router = Router();

router.use(authenticate);

// Declare /search before any /:id routes so "search" is never parsed as an event ID
router.get('/search', searchEventsHandler);
router.get('/', listEvents);
router.post('/', requireAdmin, createEventHandler);
router.put('/:id', requireAdmin, updateEventHandler);
router.delete('/:id', requireAdmin, deleteEventHandler);
router.post('/:id/book', bookEventHandler);
router.post('/:id/add-seats', requireAdmin, addSeatsHandler);

export default router;
