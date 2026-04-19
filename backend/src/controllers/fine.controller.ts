import { Request, Response } from 'express';
import { prisma } from "../lib/prisma";

const FINE_RATE_PER_DAY = 1.0; // $1.00 per day

export const checkOverdueBooks = async (req: Request, res: Response): Promise<void> => {
  try {
    const now = new Date();
    
    // 1. Find all active transactions that are past their due date
    const overdueTransactions = await prisma.issueTransaction.findMany({
      where: {
        status: "active",
        due_date: { lt: now }
      }
    });

    const results = {
      updated: 0,
      finesCreated: 0
    };

    for (const tx of overdueTransactions) {
      // 2. Mark as overdue if not already
      await prisma.issueTransaction.update({
        where: { id: tx.id },
        data: { status: "overdue" }
      });
      results.updated++;

      // 3. Calculate fine (days since due_date)
      const diffTime = Math.abs(now.getTime() - tx.due_date.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const amount = diffDays * FINE_RATE_PER_DAY;

      // 4. Create or Update Fine record
      await prisma.fine.upsert({
        where: { transaction_id: tx.id },
        update: { amount: amount },
        create: {
          transaction_id: tx.id,
          user_id: tx.user_id,
          amount: amount,
          status: "unpaid"
        }
      });
      results.finesCreated++;
    }

    res.json({ message: "Overdue check completed", results });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const payFine = async (req: Request, res: Response): Promise<void> => {
  const { fine_id } = req.body;
  try {
    const fine = await prisma.fine.update({
      where: { id: fine_id },
      data: { status: "paid" }
    });
    res.json({ message: "Fine paid successfully", fine });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const listUserFines = async (req: Request, res: Response): Promise<void> => {
  const userId = Number(req.params.userId);
  try {
    const fines = await prisma.fine.findMany({
      where: { user_id: userId },
      include: {
        transaction: {
          include: { copy: { include: { book: true } } }
        }
      }
    });
    res.json(fines);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
