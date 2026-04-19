import { Request, Response } from 'express';
import { prisma } from "../lib/prisma";

export const issueBook = async (req: Request, res: Response): Promise<void> => {
  const { user_id, copy_id } = req.body;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const copy = await tx.bookCopy.findUnique({ where: { id: copy_id } });

      if (!copy) throw new Error("Book copy not found");

      // 🔒 Check Reservation Lock
      if (copy.status === "reserved" || (copy.reserved_until && copy.reserved_until > new Date())) {
        if (copy.reserved_for_id !== user_id) {
          throw new Error("This copy is currently reserved for another student who is first in the queue.");
        }
      } else if (copy.status !== "available") {
        throw new Error("Book not available");
      }

      // 🔥 Optimistic Locking + Clear Reservation Lock
      const updated = await tx.bookCopy.updateMany({
        where: { id: copy_id, version: copy.version },
        data: { 
          status: "issued", 
          version: copy.version + 1,
          reserved_for_id: null,
          reserved_until: null
        }
      });

      if (updated.count === 0) {
        throw new Error("Race condition detected, retry");
      }

      const transaction = await tx.issueTransaction.create({
        data: {
          user_id,
          copy_id,
          branch_id: copy.branch_id,
          due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        }
      });

      await tx.auditLog.create({ data: { action: "ISSUE", user_id, copy_id } });

      return transaction;
    }, {
      maxWait: 5000,
      timeout: 15000
    });

    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const returnBook = async (req: Request, res: Response): Promise<void> => {
  const { transaction_id } = req.body;

  try {
    const transaction = await prisma.issueTransaction.update({
      where: { id: transaction_id },
      data: { status: "returned", return_date: new Date() },
      include: { copy: { include: { book: true } } }
    });

    const bookId = transaction.copy.book_id;

    // 🏆 Reservation Queue Logic: Find the oldest active reservation
    const nextReservation = await prisma.reservation.findFirst({
      where: { book_id: bookId, status: "active" },
      orderBy: { created_at: "asc" }
    });

    if (nextReservation) {
      // 1. Mark reservation as completed
      await prisma.reservation.update({
        where: { id: nextReservation.id },
        data: { status: "completed" }
      });

      // 2. Notify the user
      await prisma.notification.create({
        data: {
          user_id: nextReservation.user_id,
          title: "Book Reserved for You!",
          message: `The book "${transaction.copy.book.title}" is now HELD for you for 24 hours. Please collect it from the library.`
        }
      });
      
      // 🔒 LOCK the copy for this user for 24 hours
      await prisma.bookCopy.update({
        where: { id: transaction.copy_id },
        data: { 
          status: "reserved",
          reserved_for_id: nextReservation.user_id,
          reserved_until: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 Hours
        }
      });
    } else {
      // No reservations, just make it available
      await prisma.bookCopy.update({
        where: { id: transaction.copy_id },
        data: { 
          status: "available",
          reserved_for_id: null,
          reserved_until: null
        }
      });
    }

    await prisma.auditLog.create({
      data: {
        action: "RETURN",
        user_id: transaction.user_id,
        copy_id: transaction.copy_id
      }
    });

    res.json({ 
      message: "Returned successfully", 
      fulfilledReservation: !!nextReservation 
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
