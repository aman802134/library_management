import cron from 'node-cron';
import { prisma } from './prisma';

const FINE_RATE_PER_DAY = 1.0;

export const initAutomation = () => {
  console.log('🚀 Automation: Initializing background tasks...');

  // Run every hour
  cron.schedule('0 * * * *', async () => {
    console.log('🕒 Running scheduled maintenance tasks...');
    try {
      await checkOverdueFines();
      await checkExpiredReservations();
    } catch (err) {
      console.error('❌ Error in scheduled task:', err);
    }
  });
};

export async function checkExpiredReservations() {
  console.log("[CRON] Checking for expired reservation locks...");
  const now = new Date();

  const expiredCopies = await prisma.bookCopy.findMany({
    where: {
      status: "reserved",
      reserved_until: { lt: now }
    },
    include: { book: true }
  });

  for (const copy of expiredCopies) {
    console.log(`[CRON] Lock expired for Book: ${copy.book.title} (Copy #${copy.id})`);

    // Find the next person in line
    const nextInLine = await prisma.reservation.findFirst({
      where: { book_id: copy.book_id, status: "active" },
      orderBy: { created_at: "asc" }
    });

    if (nextInLine) {
      // Transfer the lock to the next person
      await prisma.reservation.update({
        where: { id: nextInLine.id },
        data: { status: "completed" }
      });

      await prisma.bookCopy.update({
        where: { id: copy.id },
        data: {
          reserved_for_id: nextInLine.user_id,
          reserved_until: new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
      });

      await prisma.notification.create({
        data: {
          user_id: nextInLine.user_id,
          title: "Your Turn! Book Reserved",
          message: `A previous reservation for "${copy.book.title}" expired. It is now HELD for you for 24 hours.`
        }
      });
    } else {
      // No one else waiting
      await prisma.bookCopy.update({
        where: { id: copy.id },
        data: {
          status: "available",
          reserved_for_id: null,
          reserved_until: null
        }
      });
    }
  }
}

export async function checkOverdueFines() {
  const now = new Date();
  const overdueTransactions = await prisma.issueTransaction.findMany({
    where: {
      status: "active",
      due_date: { lt: now }
    }
  });

  for (const tx of overdueTransactions) {
    await prisma.issueTransaction.update({
      where: { id: tx.id },
      data: { status: "overdue" }
    });

    const diffTime = Math.abs(now.getTime() - tx.due_date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const amount = diffDays * FINE_RATE_PER_DAY;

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
  }
  console.log(`✅ Overdue check complete. Processed ${overdueTransactions.length} transactions.`);
}
