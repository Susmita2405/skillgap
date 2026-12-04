import express from "express";
import rateLimit from "express-rate-limit";
import { protect } from "../middleware/authMiddleware.js";
import {
  getAssistantContext,
  upsertManualProfile,
  listConversations,
  createConversation,
  getConversationById,
  deleteConversation,
  clearAllConversations,
  sendChatMessage
} from "../controllers/aiAssistantController.js";

const router = express.Router();

const isProduction = process.env.NODE_ENV === "production";

const aiChatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProduction ? 30 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user?._id || "anonymous"),
  validate: { keyGeneratorIpFallback: false },
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Too many AI chat requests. Please wait a moment before sending more messages."
    });
  }
});

// All AI Career Assistant routes require authentication
router.use(protect);

router.get("/context", getAssistantContext);
router.put("/manual-profile", upsertManualProfile);

router.get("/conversations", listConversations);
router.post("/conversations", createConversation);
router.get("/conversations/:id", getConversationById);
router.delete("/conversations/:id", deleteConversation);
router.delete("/conversations", clearAllConversations);

router.post("/chat", aiChatLimiter, sendChatMessage);

export default router;
