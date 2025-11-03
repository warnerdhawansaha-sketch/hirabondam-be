import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import { getMessages, getUsersForSidebar, sendMessage, markMessagesAsRead, deleteMessage, deleteMultipleMessages, deleteWholeChat } from "../controllers/message.controller.js";

const router = express.Router();

router.get("/users", protectRoute, getUsersForSidebar);
router.get("/:id", protectRoute, getMessages);

router.post("/send/:id", protectRoute, sendMessage);
router.patch("/read/:id", protectRoute, markMessagesAsRead);

// Delete routes
router.delete("/delete/:id", protectRoute, deleteMessage);
router.delete("/delete-multiple", protectRoute, deleteMultipleMessages);
router.delete("/delete-chat/:id", protectRoute, deleteWholeChat);

export default router;
