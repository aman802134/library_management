import { Request, Response } from 'express';
import { prisma } from "../lib/prisma";

export const reserveBook = async (req: Request, res: Response): Promise<void> => {
  const { user_id, book_id } = req.body;

  try {
    const existing = await prisma.reservation.findFirst({
      where: { user_id, book_id, status: "active" }
    });

    if (existing) {
      res.status(400).json({ error: "Already reserved" });
      return;
    }

    // New check: Is the book already issued to this user?
    const alreadyIssued = await prisma.issueTransaction.findFirst({
      where: {
        user_id,
        status: "active",
        copy: { book_id }
      }
    });

    if (alreadyIssued) {
      res.status(400).json({ error: "You already have a copy of this book issued" });
      return;
    }

    const reservation = await prisma.reservation.create({
      data: { user_id, book_id }
    });

    await prisma.auditLog.create({ data: { action: "RESERVE", user_id } });

    res.json(reservation);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
