import api from "./api";

export const getAssistantContext = async () => {
  const response = await api.get("/ai-assistant/context");
  return response.data;
};

export const saveManualCareerProfile = async (profileData) => {
  const response = await api.put("/ai-assistant/manual-profile", profileData);
  return response.data;
};

export const getConversations = async () => {
  const response = await api.get("/ai-assistant/conversations");
  return response.data;
};

export const createConversation = async (payload = {}) => {
  const response = await api.post("/ai-assistant/conversations", payload);
  return response.data;
};

export const getConversationById = async (conversationId) => {
  const response = await api.get(`/ai-assistant/conversations/${conversationId}`);
  return response.data;
};

export const deleteConversation = async (conversationId) => {
  const response = await api.delete(`/ai-assistant/conversations/${conversationId}`);
  return response.data;
};

export const clearAllConversations = async () => {
  const response = await api.delete("/ai-assistant/conversations");
  return response.data;
};

export const sendCareerChatMessage = async ({
  conversationId = null,
  message,
  mode = "auto"
}) => {
  const response = await api.post(
    "/ai-assistant/chat",
    {
      conversationId,
      message,
      mode
    },
    {
      timeout: 65000
    }
  );
  return response.data;
};
