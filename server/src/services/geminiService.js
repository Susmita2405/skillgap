import { GoogleGenAI } from "@google/genai";

export const getAI = () => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
  });
};

export const getCandidateModels = () => {
  const envChatModel = process.env.GEMINI_CHAT_MODEL ? String(process.env.GEMINI_CHAT_MODEL).trim() : null;
  const envModel = process.env.GEMINI_MODEL ? String(process.env.GEMINI_MODEL).trim() : null;
  const defaults = ["gemini-3.8-flash", "gemini-3.5-flash", "gemini-3.7-flash"];

  const rawList = [envChatModel, envModel, ...defaults].filter(Boolean);
  const sanitized = [];

  for (const m of rawList) {
    // Exclude obsolete 2.5 models or duplicates
    if (!m.includes("2.5") && !sanitized.includes(m)) {
      sanitized.push(m);
    }
  }

  return sanitized.length > 0 ? sanitized : ["gemini-3.8-flash", "gemini-3.5-flash"];
};

export const executeGeminiRequest = async ({ prompt, contents, config = {} }) => {
  const ai = getAI();
  const candidateModels = getCandidateModels();
  let lastError = null;

  for (const model of candidateModels) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: contents || prompt,
          config: {
            responseMimeType: "application/json",
            ...config
          }
        });

        const text = response?.text?.trim() || "";
        if (text) {
          const cleaned = text
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/\s*```$/i, "")
            .trim();
          return JSON.parse(cleaned);
        }
      } catch (error) {
        lastError = error;
        console.warn(
          `[GeminiService] Model '${model}' attempt ${attempt} failed:`,
          error?.message || error
        );

        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
      }
    }
  }

  console.error("[GeminiService] All candidate models failed. Last error:", lastError?.message || lastError);
  throw new Error("We couldn't reach the AI service right now. Please try again.");
};

export const generateGeminiRoadmap = async ({
  targetRole,
  roleSkills,
  userSkills,
  skillGap
}) => {
  const prompt = `
You are an expert career-learning planner.

TARGET ROLE:
${targetRole}

STUDENT CURRENT SKILLS:
${JSON.stringify(userSkills, null, 2)}

ROLE REQUIRED SKILLS:
${JSON.stringify(roleSkills, null, 2)}

CURRENT SKILL GAP ANALYSIS:
${JSON.stringify(skillGap, null, 2)}

Create a realistic learning roadmap tailored to the student.
DO NOT waste roadmap time teaching skills the student already knows well.
Prioritize missing skills and respect prerequisites.

Return ONLY valid JSON with this structure:
{
  "totalWeeks": 16,
  "title": "Learning Path for ${targetRole}",
  "description": "Comprehensive personalized career preparation roadmap.",
  "items": [
    {
      "weekStart": 1,
      "weekEnd": 2,
      "title": "Topic Title",
      "description": "Topic description and objectives",
      "topics": ["Subtopic 1", "Subtopic 2"],
      "estimatedHours": 10,
      "priority": 1
    }
  ]
}
`;

  return executeGeminiRequest({ prompt });
};

const isRetryableGeminiError = (error) => {
  const status = error?.status || error?.code;
  const msg = String(error?.message || "").toLowerCase();
  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("rate limit") ||
    msg.includes("timeout")
  );
};

const modelCooldownUntil = new Map();
const MODEL_COOLDOWN_MS = 60 * 1000;
const CHAT_MODEL_TIMEOUT_MS = 18000;

const getPrioritizedChatModels = () => {
  const candidates = getCandidateModels();
  const now = Date.now();
  const healthy = [];
  const cooling = [];

  for (const m of candidates) {
    const until = modelCooldownUntil.get(m) || 0;
    if (until > now) {
      cooling.push(m);
    } else {
      healthy.push(m);
    }
  }

  return [...healthy, ...cooling];
};

export const generateGeminiCareerChatResponse = async ({
  systemInstruction,
  history = [],
  message,
  config = {}
}) => {
  const ai = getAI();
  const candidateModels = getPrioritizedChatModels();
  let lastError = null;

  const formattedHistory = Array.isArray(history)
    ? history
        .filter((item) => item && typeof item.content === "string" && item.content.trim())
        .map((item) => ({
          role: item.role === "assistant" || item.role === "model" ? "model" : "user",
          parts: [{ text: item.content }]
        }))
    : [];

  const contents = [
    ...formattedHistory,
    {
      role: "user",
      parts: [{ text: String(message || "").trim() }]
    }
  ];

  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          temperature: 0.65,
          maxOutputTokens: 2500,
          abortSignal: AbortSignal.timeout(CHAT_MODEL_TIMEOUT_MS),
          ...config
        }
      });

      const text = response?.text?.trim() || "";
      if (text) {
        modelCooldownUntil.delete(model);
        return {
          text,
          modelUsed: model
        };
      }

      throw new Error("Empty response returned from Gemini.");
    } catch (error) {
      lastError = error;
      const status = error?.status || error?.code || error?.name || "ERR";
      console.warn(
        `[GeminiService:Chat] Model '${model}' failed (${status}):`,
        error?.message || error
      );

      if (status === 401 || status === 403) {
        throw new Error(
          "Gemini API authentication failed. Please check server GEMINI_API_KEY configuration."
        );
      }

      if (isRetryableGeminiError(error) || error?.name === "TimeoutError" || error?.name === "AbortError") {
        modelCooldownUntil.set(model, Date.now() + MODEL_COOLDOWN_MS);
      }
    }
  }

  console.error(
    "[GeminiService:Chat] All candidate models failed. Last error:",
    lastError?.message || lastError
  );
  const err = new Error(
    "The AI Career Assistant could not reach Gemini right now. Please try again in a moment."
  );
  err.statusCode = 503;
  throw err;
};