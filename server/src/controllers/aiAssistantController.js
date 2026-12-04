import mongoose from "mongoose";
import ChatConversation from "../models/ChatConversation.js";
import AiCareerProfile from "../models/AiCareerProfile.js";
import ApiError from "../utils/apiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { successResponse } from "../utils/apiResponse.js";
import { generateGeminiCareerChatResponse } from "../services/geminiService.js";
import {
  buildStudentCareerContext,
  buildCareerMentorSystemInstruction
} from "../services/aiCareerContextService.js";

const MAX_MESSAGE_LENGTH = 12000;
const MAX_HISTORY_TURNS = 16;

const sanitizeString = (value, maxLength = 500) => {
  if (value === null || value === undefined) return "";
  return String(value).trim().slice(0, maxLength);
};

const sanitizeStringArray = (arr, maxItems = 40, maxItemLength = 80) => {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const result = [];

  for (const item of arr) {
    const cleaned = sanitizeString(item, maxItemLength);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
    if (result.length >= maxItems) break;
  }

  return result;
};

const sanitizeProjects = (projects) => {
  if (!Array.isArray(projects)) return [];
  return projects
    .slice(0, 15)
    .map((proj) => {
      if (typeof proj === "string") {
        const name = sanitizeString(proj, 120);
        return name ? { name, description: "", technologies: [] } : null;
      }
      if (!proj || typeof proj !== "object") return null;
      const name = sanitizeString(proj.name || proj.title, 120);
      const description = sanitizeString(proj.description, 600);
      const technologies = sanitizeStringArray(proj.technologies, 20, 50);
      if (!name && !description) return null;
      return {
        name: name || "Untitled Project",
        description,
        technologies
      };
    })
    .filter(Boolean);
};

const buildConversationTitle = (firstMessage) => {
  const singleLine = String(firstMessage || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!singleLine) return "New Career Conversation";
  if (singleLine.length <= 58) return singleLine;
  return `${singleLine.slice(0, 55).trim()}...`;
};

const formatConversationSummary = (conv) => {
  const messages = Array.isArray(conv.messages) ? conv.messages : [];
  const lastMsg = messages.length > 0 ? messages[messages.length - 1] : null;
  return {
    _id: conv._id,
    title: conv.title,
    mode: conv.mode,
    messageCount: messages.length,
    lastMessagePreview: lastMsg
      ? String(lastMsg.content || "").replace(/\s+/g, " ").slice(0, 90)
      : "",
    lastMessageAt: conv.lastMessageAt || conv.updatedAt,
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt
  };
};

// =========================================================
// GET /api/ai-assistant/context
// =========================================================
export const getAssistantContext = asyncHandler(async (req, res) => {
  const { profileStatus } = await buildStudentCareerContext(req.user._id);

  return successResponse(res, {
    message: "AI Career Assistant context loaded.",
    data: profileStatus
  });
});

// =========================================================
// PUT /api/ai-assistant/manual-profile
// =========================================================
export const upsertManualProfile = asyncHandler(async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "Invalid profile payload.");
  }

  const updatePayload = {
    education: sanitizeString(body.education, 150),
    branch: sanitizeString(body.branch, 150),
    technicalSkills: sanitizeStringArray(body.technicalSkills, 40, 80),
    programmingLanguages: sanitizeStringArray(body.programmingLanguages, 30, 60),
    frameworks: sanitizeStringArray(body.frameworks, 40, 80),
    tools: sanitizeStringArray(body.tools, 40, 80),
    projects: sanitizeProjects(body.projects),
    certifications: sanitizeStringArray(body.certifications, 25, 120),
    experience: sanitizeString(body.experience, 1500),
    targetRole: sanitizeString(body.targetRole, 150),
    careerInterests: sanitizeString(body.careerInterests, 500)
  };

  const hasMeaningfulData = Boolean(
    updatePayload.education ||
      updatePayload.branch ||
      updatePayload.targetRole ||
      updatePayload.careerInterests ||
      updatePayload.experience ||
      updatePayload.technicalSkills.length ||
      updatePayload.programmingLanguages.length ||
      updatePayload.frameworks.length ||
      updatePayload.tools.length ||
      updatePayload.projects.length ||
      updatePayload.certifications.length
  );

  if (!hasMeaningfulData) {
    throw new ApiError(
      400,
      "Please enter at least your education, skills, or target job role."
    );
  }

  const savedProfile = await AiCareerProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: updatePayload },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  const { profileStatus } = await buildStudentCareerContext(req.user._id, "manual");

  return successResponse(res, {
    message: "Your career profile has been saved for AI mentoring.",
    data: {
      manualProfile: savedProfile,
      profileStatus
    }
  });
});

// =========================================================
// GET /api/ai-assistant/conversations
// =========================================================
export const listConversations = asyncHandler(async (req, res) => {
  const conversations = await ChatConversation.find({
    user: req.user._id
  })
    .select("title mode messages lastMessageAt createdAt updatedAt")
    .sort({ updatedAt: -1 })
    .limit(50)
    .lean();

  return successResponse(res, {
    message: "Conversations retrieved.",
    data: conversations.map(formatConversationSummary)
  });
});

// =========================================================
// POST /api/ai-assistant/conversations
// =========================================================
export const createConversation = asyncHandler(async (req, res) => {
  const requestedMode = ["auto", "resume", "manual"].includes(req.body?.mode)
    ? req.body.mode
    : "auto";
  const title = sanitizeString(req.body?.title, 160) || "New Career Conversation";

  const conversation = await ChatConversation.create({
    user: req.user._id,
    title,
    mode: requestedMode,
    messages: [],
    lastMessageAt: new Date()
  });

  return successResponse(res, {
    statusCode: 201,
    message: "New conversation started.",
    data: conversation
  });
});

// =========================================================
// GET /api/ai-assistant/conversations/:id
// =========================================================
export const getConversationById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid conversation ID.");
  }

  const conversation = await ChatConversation.findOne({
    _id: id,
    user: req.user._id
  }).lean();

  if (!conversation) {
    throw new ApiError(404, "Conversation not found.");
  }

  return successResponse(res, {
    message: "Conversation loaded.",
    data: conversation
  });
});

// =========================================================
// DELETE /api/ai-assistant/conversations/:id
// =========================================================
export const deleteConversation = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid conversation ID.");
  }

  const deleted = await ChatConversation.findOneAndDelete({
    _id: id,
    user: req.user._id
  }).lean();

  if (!deleted) {
    throw new ApiError(404, "Conversation not found.");
  }

  return successResponse(res, {
    message: "Conversation deleted.",
    data: { id }
  });
});

// =========================================================
// DELETE /api/ai-assistant/conversations
// =========================================================
export const clearAllConversations = asyncHandler(async (req, res) => {
  const result = await ChatConversation.deleteMany({
    user: req.user._id
  });

  return successResponse(res, {
    message: "All conversations cleared.",
    data: { deletedCount: result.deletedCount || 0 }
  });
});

// =========================================================
// POST /api/ai-assistant/chat
// Every user message triggers a fresh Gemini API request.
// =========================================================
export const sendChatMessage = asyncHandler(async (req, res) => {
  const rawMessage = req.body?.message;
  const conversationId = req.body?.conversationId;
  const requestedMode = ["auto", "resume", "manual"].includes(req.body?.mode)
    ? req.body.mode
    : "auto";

  if (typeof rawMessage !== "string" || !rawMessage.trim()) {
    throw new ApiError(400, "Please enter a message before sending.");
  }

  const trimmedMessage = rawMessage.trim();
  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    throw new ApiError(
      400,
      `Message is too long (${trimmedMessage.length} characters). Maximum allowed is ${MAX_MESSAGE_LENGTH} characters.`
    );
  }

  let conversation = null;
  if (conversationId) {
    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      throw new ApiError(400, "Invalid conversation ID.");
    }

    conversation = await ChatConversation.findOne({
      _id: conversationId,
      user: req.user._id
    });

    if (!conversation) {
      throw new ApiError(404, "Conversation not found.");
    }
  }

  // Gather personalized student context (resume or manual profile + skill gap + roadmap + progress)
  const { contextSummaryText, profileStatus } = await buildStudentCareerContext(
    req.user._id,
    requestedMode
  );

  const systemInstruction = buildCareerMentorSystemInstruction({
    contextSummaryText,
    profileStatus
  });

  // Extract recent turns for conversation continuity
  const recentHistory = conversation
    ? conversation.messages.slice(-MAX_HISTORY_TURNS).map((m) => ({
        role: m.role,
        content: m.content
      }))
    : [];

  // Live Gemini API call (never cached, never mocked, never hardcoded)
  const { text: aiReplyText, modelUsed } = await generateGeminiCareerChatResponse({
    systemInstruction,
    history: recentHistory,
    message: trimmedMessage
  });

  const now = new Date();
  const userMessageObj = {
    role: "user",
    content: trimmedMessage,
    contextMode: profileStatus.activeContextMode,
    createdAt: now
  };

  const assistantMessageObj = {
    role: "assistant",
    content: aiReplyText,
    modelUsed,
    contextMode: profileStatus.activeContextMode,
    createdAt: new Date()
  };

  if (!conversation) {
    conversation = await ChatConversation.create({
      user: req.user._id,
      title: buildConversationTitle(trimmedMessage),
      mode: requestedMode,
      messages: [userMessageObj, assistantMessageObj],
      lastMessageAt: assistantMessageObj.createdAt
    });
  } else {
    if (
      conversation.messages.length === 0 &&
      (!conversation.title || conversation.title === "New Career Conversation")
    ) {
      conversation.title = buildConversationTitle(trimmedMessage);
    }
    conversation.mode = requestedMode;
    conversation.messages.push(userMessageObj, assistantMessageObj);
    conversation.lastMessageAt = assistantMessageObj.createdAt;
    await conversation.save();
  }

  const savedMessages = conversation.messages;
  const savedUserMessage = savedMessages[savedMessages.length - 2];
  const savedAssistantMessage = savedMessages[savedMessages.length - 1];

  return successResponse(res, {
    statusCode: 200,
    message: "Response generated by Gemini AI.",
    data: {
      conversationId: conversation._id,
      conversationSummary: formatConversationSummary(conversation),
      userMessage: savedUserMessage,
      assistantMessage: savedAssistantMessage,
      modelUsed,
      profileStatus
    }
  });
});
