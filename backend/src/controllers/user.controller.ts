import { Request, Response } from 'express';
import { prisma } from "../lib/prisma";

export const getUserDashboard = async (req: Request, res: Response): Promise<void> => {
  const userId = parseInt(req.params.id as string);
  console.log("Fetching dashboard for ID:", userId, "(type:", typeof userId, ")");

  if (isNaN(userId)) {
    res.status(400).json({ error: "Invalid user ID" });
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        transactions: true,
        reservations: { include: { book: true } },
        fines: true
      }
    });

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // 🎯 Enrich reservations with Queue Position
    const enrichedReservations = await Promise.all(user.reservations.map(async (reser: any) => {
      if (reser.status !== "active") return reser;
      
      const countAhead = await prisma.reservation.count({
        where: {
          book_id: reser.book_id,
          status: "active",
          created_at: { lt: reser.created_at }
        }
      });
      
      return { ...reser, queuePosition: countAhead + 1 };
    }));

    // Don't expose password hash
    const { password_hash, ...safeUser } = user as any;
    res.json({ ...safeUser, reservations: enrichedReservations });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const getUserNotifications = async (req: Request, res: Response): Promise<void> => {
  const userId = parseInt(req.params.id as string);
  try {
    const notifications = await prisma.notification.findMany({
      where: { user_id: userId },
      orderBy: { created_at: "desc" }
    });
    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const markNotificationRead = async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string);
  try {
    await prisma.notification.update({
      where: { id },
      data: { is_read: true }
    });
    res.json({ message: "Marked as read" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
