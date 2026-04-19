import express from 'express';
import { authenticate, requireLibrarian } from '../middleware/auth.middleware';
import { checkOverdueBooks, payFine, listUserFines } from '../controllers/fine.controller';

const router = express.Router();

// Librarian only: Trigger the system-wide overdue check
router.get('/check', authenticate, requireLibrarian, checkOverdueBooks);

// Student/User: List own fines
router.get('/user/:userId', authenticate, listUserFines);

// Student/User: Pay a specific fine
router.post('/pay', authenticate, payFine);

export default router;
