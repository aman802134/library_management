import { Request, Response } from 'express';
import { prisma } from "../lib/prisma";
import { mockRedis } from "../lib/cache";

export const searchBooks = async (req: Request, res: Response): Promise<void> => {
  const { q } = req.query;
  const cacheKey = `search:${q || 'all'}`;

  try {
    // 🎯 Caching Layer Check
    const cachedData = mockRedis.get(cacheKey);
    if (cachedData) {
      res.json(cachedData);
      return;
    }

    const books = await prisma.book.findMany({
      where: {
        OR: [
          { title: { contains: (q as string) || "", mode: "insensitive" } },
          { author: { contains: (q as string) || "", mode: "insensitive" } },
          { category: { contains: (q as string) || "", mode: "insensitive" } }
        ]
      },
      include: { copies: true }
    });

    // 🎯 Cache the results
    mockRedis.set(cacheKey, books, 60);

    res.json(books);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const getPopularBooks = async (req: Request, res: Response): Promise<void> => {
  try {
    const popularBooks = await prisma.book.findMany({
      take: 6,
      include: {
        _count: {
          select: { copies: true }
        },
        copies: {
          include: {
            _count: {
              select: { transactions: true }
            }
          }
        }
      }
    });

    // Calculate total transactions per book manually since Prisma deep _count is tricky
    const sorted = popularBooks
      .map(book => ({
        ...book,
        totalIssues: book.copies.reduce((sum, copy) => sum + copy._count.transactions, 0)
      }))
      .sort((a, b) => b.totalIssues - a.totalIssues);

    res.json(sorted);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};
