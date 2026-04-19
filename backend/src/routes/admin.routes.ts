import express from 'express';
import { authenticate, requireLibrarian } from '../middleware/auth.middleware';
import {
  addBook,
  addBookCopy,
  listAllBooks,
  listAllTransactions,
  listAllUsers,
  listBranches,
  listAllFines,
  simulateOverdueBook,
  deleteBookCopy,
  deleteBook
} from '../controllers/admin.controller';

const router = express.Router();

// All admin routes require authentication + librarian role
router.use(authenticate, requireLibrarian);

router.get('/books', listAllBooks);
router.post('/books', addBook);
router.post('/books/copy', addBookCopy);
router.delete('/books/copy/:id', deleteBookCopy);
router.delete('/books/:id', deleteBook);
router.get('/transactions', listAllTransactions);
router.get('/users', listAllUsers);
router.get('/branches', listBranches);
router.get('/fines', listAllFines);
router.post('/test/simulate-overdue', simulateOverdueBook);

export default router;
