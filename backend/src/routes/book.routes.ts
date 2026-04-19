import express from "express";
import { searchBooks, getPopularBooks } from "../controllers/book.controller";

const router = express.Router();

/**
 * @swagger
 * /books/search:
 *   get:
 *     summary: Search for books with caching
 *     tags: [Books]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *     responses:
 *       200: { description: List of books }
 */
router.get("/search", searchBooks);

/**
 * @swagger
 * /books/popular:
 *   get:
 *     summary: Get popular books (Discovery Engine)
 *     tags: [Books]
 *     responses:
 *       200: { description: Trending books list }
 */
router.get("/popular", getPopularBooks);

export default router;
