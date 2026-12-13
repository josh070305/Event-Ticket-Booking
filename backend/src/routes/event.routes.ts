import { Router } from 'express';
import {
  createEventHandler,
  deleteEventHandler,
  listEvents,
  updateEventHandler,
} from '../controllers/event.controller';
import { authenticate } from '../middleware/authenticate';
import { requireAdmin } from '../middleware/requireAdmin';

const router = Router();

router.use(authenticate);

router.get('/', listEvents);
router.post('/', requireAdmin, createEventHandler);
router.put('/:id', requireAdmin, updateEventHandler);
router.delete('/:id', requireAdmin, deleteEventHandler);

export default router;
