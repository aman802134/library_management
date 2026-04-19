import express from "express";
import { getUserDashboard, getUserNotifications, markNotificationRead } from "../controllers/user.controller";

const router = express.Router();

router.get("/:id", getUserDashboard);
router.get("/:id/notifications", getUserNotifications);
router.post("/notifications/:id/read", markNotificationRead);

export default router;
