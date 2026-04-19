import express from "express";
import { issueBook, returnBook } from "../controllers/transaction.controller";

const router = express.Router();

router.post("/issue", issueBook);
router.post("/return", returnBook);

export default router;
