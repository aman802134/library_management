import { Response } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth.middleware';
import { mockRedis } from '../lib/cache';

export const addBook = async (req: AuthRequest, res: Response): Promise<void> => {
  const { title, author, isbn, category, description } = req.body;
  try {
    const book = await prisma.book.create({ data: { title, author, isbn, category, description } });
    res.json(book);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const addBookCopy = async (req: AuthRequest, res: Response): Promise<void> => {
  const { book_id, branch_id } = req.body;
  try {
    const copy = await prisma.bookCopy.create({ 
      data: { book_id, branch_id },
      include: { book: true }
    });

    // 🎯 Check if anyone is waiting for this book
    const nextReservation = await prisma.reservation.findFirst({
      where: { book_id: book_id, status: "active" },
      orderBy: { created_at: "asc" }
    });

    if (nextReservation) {
      // 1. Mark reservation as completed (fulfilled)
      await prisma.reservation.update({
        where: { id: nextReservation.id },
        data: { status: "completed" }
      });

      // 2. Notify the user
      await prisma.notification.create({
        data: {
          user_id: nextReservation.user_id,
          title: "New Copy Available!",
          message: `Good news! A new copy of "${copy.book.title}" has been added to the library.`
        }
      });
    }

    res.json(copy);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const listAllBooks = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const books = await prisma.book.findMany({
      include: {
        copies: { include: { branch: true } }
      }
    });
    res.json(books);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const listAllTransactions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const transactions = await prisma.issueTransaction.findMany({
      include: {
        user: { select: { id: true, full_name: true, email: true } },
        copy: { include: { book: true } },
        branch: true
      },
      orderBy: { issue_date: 'desc' }
    });
    res.json(transactions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const listAllUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const users = await prisma.user.findMany({
      include: { role: true, branch: true },
    });
    // Strip password_hash before sending to client
    const safeUsers = users.map((user: any) => {
      const { password_hash, ...rest } = user;
      return rest;
    });
    res.json(safeUsers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const listBranches = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const branches = await prisma.branch.findMany();
    res.json(branches);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const listAllFines = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const fines = await prisma.fine.findMany({
      include: {
        user: { select: { full_name: true, email: true } },
        transaction: { include: { copy: { include: { book: true } } } }
      },
      orderBy: { id: 'desc' }
    });
    res.json(fines);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const simulateOverdueBook = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Find the most recent active transaction
    const latestTx = await prisma.issueTransaction.findFirst({
      where: { status: "active" },
      orderBy: { id: 'desc' }
    });

    if (!latestTx) {
      res.status(404).json({ error: "No active transactions found to simulate overdue status." });
      return;
    }

    // Set due_date to 5 days ago
    const fiveDaysAgo = new Date();
    fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);

    await prisma.issueTransaction.update({
      where: { id: latestTx.id },
      data: { due_date: fiveDaysAgo }
    });

    res.json({ message: "Successfully made Transaction #" + latestTx.id + " overdue (5 days past due)." });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteBookCopy = async (req: AuthRequest, res: Response): Promise<void> => {
  const copyId = parseInt(req.params.id);
  try {
    // Check if the copy is currently issued
    const copy = await prisma.bookCopy.findUnique({
      where: { id: copyId },
      include: { transactions: { where: { status: "active" } } }
    });

    if (!copy) {
      res.status(404).json({ error: "Copy not found" });
      return;
    }

    if (copy.transactions.length > 0) {
      res.status(400).json({ error: "Cannot delete a copy that is currently issued to a student." });
      return;
    }

    await prisma.bookCopy.delete({ where: { id: copyId } });
    
    // 🎯 Clear search cache so users don't see deleted copies
    mockRedis.clear();
    
    res.json({ message: "Copy deleted successfully" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const deleteBook = async (req: AuthRequest, res: Response): Promise<void> => {
  const bookId = parseInt(req.params.id);
  try {
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: { copies: true }
    });

    if (!book) {
      res.status(404).json({ error: "Book not found" });
      return;
    }

    if (book.copies.length > 0) {
      res.status(400).json({ error: "Please delete all physical copies of this book before removing the entry." });
      return;
    }

    await prisma.book.delete({ where: { id: bookId } });

    // 🎯 Clear search cache
    mockRedis.clear();

    res.json({ message: "Book entry removed successfully" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
