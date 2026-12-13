import { Router } from 'express';
import {
  cancelBookingHandler,
  getMyBookingsHandler,
} from '../controllers/booking.controller';
import { authenticate } from '../middleware/authenticate';

const router = Router();

router.use(authenticate);

router.get('/me', getMyBookingsHandler);
router.post('/:id/cancel', cancelBookingHandler);

export default router;
