import express from "express";
import { reserveBook } from "../controllers/reservation.controller";

const router = express.Router();

router.post("/", reserveBook);

export default router;
