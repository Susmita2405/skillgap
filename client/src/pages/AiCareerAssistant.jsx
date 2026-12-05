import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bot,
  Send,
  Plus,
  Trash2,
  MessageSquare,
  FileText,
  PenTool,
  Sparkles,
  Target,
  Briefcase,
  FolderKanban,
  Award,
  ClipboardList,
  AlertCircle,
  RefreshCw,
  History,
  X,
  Copy,
  Check,
  Edit3,
  ArrowRight,
  Eraser
} from "lucide-react";
import {
  getAssistantContext,
  saveManualCareerProfile,
  getConversations,
  getConversationById,
  deleteConversation,
  clearAllConversations,
  sendCareerChatMessage
} from "../services/aiAssistantService";
import MarkdownRenderer from "../components/ai/MarkdownRenderer";
import ManualProfileModal from "../components/ai/ManualProfileModal";
import ConfirmModal from "../components/ConfirmModal";
import { useAuth } from "../context/AuthContext";

const SUGGESTION_CARDS = [
  {
    id: "resume",
    title: "Improve my resume",
    description: "Get ATS tips, stronger bullets, and section-by-section improvements.",
    icon: FileText,
    prompt:
      "Review my current profile/resume and tell me specifically how to improve my resume summary, skills presentation, projects, and ATS score."
  },
  {
    id: "skill-gaps",
    title: "Analyze my skill gaps",
    description: "Identify missing skills and what to learn first for your target role.",
    icon: Target,
    prompt:
      "Analyze my current skills against my target career role. Identify my strong skills, missing skills, and the exact order I should learn them."
  },
  {
    id: "tcs-interview",
    title: "Prepare me for a TCS interview",
    description: "Practice technical + HR questions tailored to your actual skills.",
    icon: Briefcase,
    prompt:
      "Prepare me for a TCS Software Developer interview based on my actual skills and projects. Include key technical questions, HR questions, and weak areas I should brush up on."
  },
  {
    id: "projects",
    title: "Suggest projects based on my skills",
    description: "Get portfolio-ready project ideas with architecture & tech stack.",
    icon: FolderKanban,
    prompt:
      "Suggest 3 impactful, resume-worthy projects I should build based on my current skills and missing skills, including features and tech stack for each."
  },
  {
    id: "job-ready",
    title: "Help me become job-ready",
    description: "Build a practical step-by-step action plan for placements.",
    icon: Award,
    prompt:
      "Create a practical 4-week job-readiness action plan for me based on my current skills, readiness level, and target role."
  },
  {
    id: "job-description",
    title: "Analyze a job description",
    description: "Paste any company JD to compare required vs. your current skills.",
    icon: ClipboardList,
    opensJdHelper: true
  }
];

const formatRelativeTime = (dateInput) => {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
};

export default function AiCareerAssistant() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [contextStatus, setContextStatus] = useState(null);
  const [contextLoading, setContextLoading] = useState(true);

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingConversation, setLoadingConversation] = useState(false);

  const [mode, setMode] = useState("auto");
  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);

  const [errorBanner, setErrorBanner] = useState(null);
  const [failedPrompt, setFailedPrompt] = useState(null);

  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [savingManual, setSavingManual] = useState(false);

  const [jdHelperOpen, setJdHelperOpen] = useState(false);
  const [jdCompanyRole, setJdCompanyRole] = useState("");
  const [jdText, setJdText] = useState("");

  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [confirmClearAllOpen, setConfirmClearAllOpen] = useState(false);
  const [confirmClearCurrentOpen, setConfirmClearCurrentOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Load initial student context and conversation list
  useEffect(() => {
    let mounted = true;

    const loadInitial = async () => {
      try {
        setContextLoading(true);
        const [ctxRes, convRes] = await Promise.all([
          getAssistantContext(),
          getConversations()
        ]);

        if (!mounted) return;
        setContextStatus(ctxRes?.data || null);
        setConversations(Array.isArray(convRes?.data) ? convRes.data : []);
      } catch (err) {
        if (!mounted) return;
        setErrorBanner(
          err?.response?.data?.message ||
            "Could not load AI Career Assistant data. Please refresh."
        );
      } finally {
        if (mounted) setContextLoading(false);
      }
    };

    loadInitial();
    return () => {
      mounted = false;
    };
  }, []);

  // Scroll to bottom when messages or loading state changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [inputValue]);

  const refreshConversations = async () => {
    try {
      const convRes = await getConversations();
      setConversations(Array.isArray(convRes?.data) ? convRes.data : []);
    } catch {
      // ignore non-fatal sidebar refresh errors
    }
  };

  const handleSelectConversation = async (convId) => {
    if (!convId || convId === activeConversationId) {
      setHistoryDrawerOpen(false);
      return;
    }

    try {
      setLoadingConversation(true);
      setErrorBanner(null);
      setFailedPrompt(null);
      const res = await getConversationById(convId);
      const conv = res?.data;
      if (conv) {
        setActiveConversationId(conv._id);
        setMessages(Array.isArray(conv.messages) ? conv.messages : []);
        if (conv.mode) setMode(conv.mode);
      }
      setHistoryDrawerOpen(false);
    } catch (err) {
      setErrorBanner(
        err?.response?.data?.message || "Failed to load selected conversation."
      );
    } finally {
      setLoadingConversation(false);
    }
  };

  const handleNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    setErrorBanner(null);
    setFailedPrompt(null);
    setJdHelperOpen(false);
    setHistoryDrawerOpen(false);
    textareaRef.current?.focus();
  };

  const handleDeleteConversation = async (convId, e) => {
    if (e) e.stopPropagation();
    try {
      await deleteConversation(convId);
      setConversations((prev) => prev.filter((c) => c._id !== convId));
      if (activeConversationId === convId) {
        setActiveConversationId(null);
        setMessages([]);
      }
    } catch (err) {
      setErrorBanner(
        err?.response?.data?.message || "Unable to delete conversation."
      );
    }
  };

  const handleClearCurrentConversation = async () => {
    setConfirmClearCurrentOpen(false);
    if (!activeConversationId) {
      setMessages([]);
      setErrorBanner(null);
      return;
    }
    await handleDeleteConversation(activeConversationId);
  };

  const handleClearAllConversations = async () => {
    setConfirmClearAllOpen(false);
    try {
      await clearAllConversations();
      setConversations([]);
      setActiveConversationId(null);
      setMessages([]);
      setErrorBanner(null);
    } catch (err) {
      setErrorBanner(
        err?.response?.data?.message || "Unable to clear conversation history."
      );
    }
  };

  const handleSendMessage = async (textOverride = null, modeOverride = null) => {
    const rawText = textOverride !== null ? textOverride : inputValue;
    const trimmed = String(rawText || "").trim();

    if (!trimmed || sending) return;
    if (trimmed.length > 12000) {
      setErrorBanner(
        "Your message exceeds the 12,000-character limit. Please shorten it slightly."
      );
      return;
    }

    const activeMode = modeOverride || mode;

    setErrorBanner(null);
    setFailedPrompt(null);
    if (textOverride === null) {
      setInputValue("");
    }

    // Optimistically show user message while Gemini responds
    const tempUserId = `temp-user-${Date.now()}`;
    const optimisticUserMsg = {
      _id: tempUserId,
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString()
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setSending(true);

    try {
      const response = await sendCareerChatMessage({
        conversationId: activeConversationId,
        message: trimmed,
        mode: activeMode
      });

      const payload = response?.data;
      if (!payload?.assistantMessage) {
        throw new Error("Empty response from AI Career Assistant.");
      }

      setActiveConversationId(payload.conversationId);
      if (payload.profileStatus) {
        setContextStatus(payload.profileStatus);
      }

      setMessages((prev) => {
        const withoutTemp = prev.filter((m) => m._id !== tempUserId);
        return [...withoutTemp, payload.userMessage, payload.assistantMessage];
      });

      await refreshConversations();
    } catch (err) {
      // Remove optimistic message so nothing fake is persisted/shown, and allow 1-click retry
      setMessages((prev) => prev.filter((m) => m._id !== tempUserId));
      setFailedPrompt({ text: trimmed, mode: activeMode });
      setErrorBanner(
        err?.response?.data?.message ||
          err?.message ||
          "Gemini API request failed. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  const handleRetryFailed = () => {
    if (!failedPrompt || sending) return;
    handleSendMessage(failedPrompt.text, failedPrompt.mode);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleCopyMessage = async (msgId, content) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMsgId(msgId);
      setTimeout(() => setCopiedMsgId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleSuggestionClick = (card) => {
    if (card.opensJdHelper) {
      setJdHelperOpen(true);
      return;
    }
    handleSendMessage(card.prompt);
  };

  const handleResumeEntryClick = () => {
    if (contextStatus?.hasResume) {
      setMode("resume");
      handleSendMessage(
        "I have uploaded my resume. Analyze my existing resume and skill profile against my target career role, and tell me what skills, projects, and resume sections I should improve.",
        "resume"
      );
    } else {
      navigate("/resume-analysis");
    }
  };

  const handleSaveManualProfile = async (formData, analyzeNow) => {
    try {
      setSavingManual(true);
      setErrorBanner(null);
      const res = await saveManualCareerProfile(formData);
      if (res?.data?.profileStatus) {
        setContextStatus(res.data.profileStatus);
      }
      setMode("manual");
      setManualModalOpen(false);

      if (analyzeNow) {
        const analysisPrompt =
          "I just entered my education, skills, projects, and target role manually (I don't have a resume yet). Please analyze my current profile and provide: 1) Current skill assessment, 2) Missing technical skills, 3) Skills that need improvement, 4) Recommended learning order, 5) Suitable projects to build, 6) Resume-building guidance, 7) Job-readiness recommendations, and 8) A personalized learning plan.";
        await handleSendMessage(analysisPrompt, "manual");
      }
    } catch (err) {
      setErrorBanner(
        err?.response?.data?.message || "Failed to save your manual skills profile."
      );
    } finally {
      setSavingManual(false);
    }
  };

  const handleAnalyzeJdSubmit = (e) => {
    e.preventDefault();
    const cleanedJd = jdText.trim();
    if (!cleanedJd) return;

    const companyHeader = jdCompanyRole.trim()
      ? `Target Company / Role: ${jdCompanyRole.trim()}\n\n`
      : "";

    const composedPrompt = `${companyHeader}Please analyze this job description, compare it with my current skills/resume, show matching skills, missing skills, skills needing improvement, recommended projects, resume edits, and a practical preparation strategy:\n\n${cleanedJd}`;

    setJdHelperOpen(false);
    setJdCompanyRole("");
    setJdText("");
    handleSendMessage(composedPrompt);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="p-4 border-b border-slate-800 space-y-2.5">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
        >
          <Plus size={16} />
          New Chat
        </button>

        <button
          type="button"
          onClick={() => setManualModalOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-blue-500/40 hover:bg-slate-800 hover:text-white"
        >
          <Edit3 size={14} className="text-blue-400" />
          {contextStatus?.hasManualProfile
            ? "Update Manual Skills"
            : "Enter Skills Manually"}
        </button>
      </div>

      <div className="flex items-center justify-between px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        <span>Chat History ({conversations.length})</span>
        {conversations.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearAllOpen(true)}
            className="text-red-400 hover:text-red-300 transition"
          >
            Clear All
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1.5">
        {conversations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-500 mt-2">
            No conversations yet. Ask Gemini anything about your career!
          </div>
        ) : (
          conversations.map((conv) => {
            const isActive = conv._id === activeConversationId;
            return (
              <div
                key={conv._id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectConversation(conv._id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    handleSelectConversation(conv._id);
                  }
                }}
                className={`group flex items-start justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                  isActive
                    ? "border-blue-500/50 bg-blue-600/15 text-white"
                    : "border-transparent bg-slate-900/40 text-slate-300 hover:border-slate-800 hover:bg-slate-800/60"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <MessageSquare
                      size={13}
                      className={isActive ? "text-blue-400 shrink-0" : "text-slate-500 shrink-0"}
                    />
                    <span className="truncate text-xs font-semibold">
                      {conv.title || "Career Conversation"}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                    <span>{formatRelativeTime(conv.lastMessageAt || conv.updatedAt)}</span>
                    <span>•</span>
                    <span>{conv.messageCount || 0} msgs</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleDeleteConversation(conv._id, e)}
                  title="Delete conversation"
                  className="opacity-70 group-hover:opacity-100 rounded-md p-1 text-slate-500 hover:bg-red-500/10 hover:text-red-400 transition"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-slate-950/75 text-white overflow-hidden">
      {/* Desktop Chat History Sidebar */}
      <aside className="hidden md:flex w-72 shrink-0 flex-col border-r border-slate-800 bg-slate-900/60">
        {renderSidebarContent()}
      </aside>

      {/* Mobile History Drawer */}
      {historyDrawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            onClick={() => setHistoryDrawerOpen(false)}
            className="fixed inset-0 bg-black/70"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-slate-800 bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <span className="text-sm font-bold text-white">Conversations</span>
              <button
                type="button"
                onClick={() => setHistoryDrawerOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{renderSidebarContent()}</div>
          </aside>
        </div>
      )}

      {/* Main Chat Container */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Header */}
        <header className="border-b border-slate-800 bg-slate-950/90 px-4 py-3.5 sm:px-6">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setHistoryDrawerOpen(true)}
                className="md:hidden rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white"
                title="Chat History"
              >
                <History size={18} />
              </button>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-600/20 text-blue-400">
                <Bot size={22} />
              </div>

              <div>
                <h1 className="text-base sm:text-lg font-bold text-white leading-tight">
                  AI Career Assistant
                </h1>
                <p className="text-xs text-slate-400">
                  Your Personal AI-Powered Career Mentor
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearCurrentOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-red-500/30 hover:text-red-300"
                >
                  <Eraser size={14} />
                  <span className="hidden sm:inline">Clear Conversation</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleNewChat}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600/20 border border-blue-500/30 px-3 py-2 text-xs font-semibold text-blue-300 transition hover:bg-blue-600/30"
              >
                <Plus size={14} />
                <span>New Chat</span>
              </button>
            </div>
          </div>

          {/* Context Status Bar */}
          {!contextLoading && contextStatus && (
            <div className="mx-auto mt-3 flex max-w-5xl flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-900/60 px-3.5 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-slate-300">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 font-medium ${
                    contextStatus.hasResume
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : contextStatus.hasManualProfile
                      ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                      : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                  }`}
                >
                  <Sparkles size={12} />
                  {contextStatus.hasResume
                    ? `Resume: ${contextStatus.resumeFileName || "Uploaded"}`
                    : contextStatus.hasManualProfile
                    ? "Manual Skills Profile Active"
                    : "No Resume or Manual Profile Yet"}
                </span>

                {contextStatus.targetRole && (
                  <span className="rounded-lg border border-slate-700 bg-slate-950/70 px-2 py-0.5 text-slate-300">
                    Role: <strong className="text-white">{contextStatus.targetRole}</strong>
                  </span>
                )}

                {contextStatus.readinessScore !== null &&
                  contextStatus.readinessScore !== undefined && (
                    <span className="rounded-lg border border-slate-700 bg-slate-950/70 px-2 py-0.5 text-slate-300">
                      Readiness: <strong className="text-blue-400">{contextStatus.readinessScore}%</strong>
                    </span>
                  )}

                {contextStatus.missingSkillsCount > 0 && (
                  <span className="rounded-lg border border-slate-700 bg-slate-950/70 px-2 py-0.5 text-slate-300">
                    Missing Skills: <strong className="text-amber-300">{contextStatus.missingSkillsCount}</strong>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {contextStatus.hasResume && contextStatus.hasManualProfile && (
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                    aria-label="Context mode"
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
                  >
                    <option value="auto">Context: Auto</option>
                    <option value="resume">Context: Resume</option>
                    <option value="manual">Context: Manual Skills</option>
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => setManualModalOpen(true)}
                  className="text-blue-400 hover:text-blue-300 font-medium transition"
                >
                  {contextStatus.hasManualProfile ? "Edit Manual Skills" : "No Resume? Enter Skills"}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Scrollable Conversation Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-4xl">
            {loadingConversation ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center text-slate-400">
                <div className="h-9 w-9 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />
                <p className="mt-3 text-sm">Loading conversation...</p>
              </div>
            ) : messages.length === 0 ? (
              /* Welcome Screen */
              <div className="space-y-7 py-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-7">
                  <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300">
                    <Bot size={14} />
                    Powered by Google Gemini AI
                  </div>
                  <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-white">
                    Hi {user?.name ? user.name.split(" ")[0] : "there"}, how can I help your career today?
                  </h2>
                  <p className="mt-2 text-sm text-slate-400 max-w-2xl leading-relaxed">
                    Ask me to improve your resume, compare your skills against any company job description, recommend portfolio projects, or prepare you for technical and HR interviews.
                  </p>

                  {/* Two clear entry options */}
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={handleResumeEntryClick}
                      className="flex items-start gap-3.5 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-left transition hover:border-blue-500/50 hover:bg-slate-900"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
                        <FileText size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-white">
                            I have uploaded my resume
                          </span>
                          <ArrowRight size={15} className="text-blue-400 shrink-0" />
                        </div>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                          {contextStatus?.hasResume
                            ? `Use "${contextStatus.resumeFileName}" & your SkillPath analysis right away.`
                            : "Upload your PDF in Resume Analysis so I can review your exact skills & projects."}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setManualModalOpen(true)}
                      className="flex items-start gap-3.5 rounded-2xl border border-blue-500/30 bg-blue-600/10 p-4 text-left transition hover:border-blue-400 hover:bg-blue-600/15"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                        <PenTool size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-white">
                            I don&apos;t have a resume yet – Enter my skills manually
                          </span>
                          <ArrowRight size={15} className="text-blue-300 shrink-0" />
                        </div>
                        <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                          Add your degree, skills, languages, tools, projects &amp; target role for personalized mentoring.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 6 Suggestion Cards */}
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Popular Career Prompts
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {SUGGESTION_CARDS.map((card) => {
                      const Icon = card.icon;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => handleSuggestionClick(card)}
                          className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-left transition hover:border-blue-500/50 hover:bg-slate-900"
                        >
                          <div>
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 transition group-hover:bg-blue-600 group-hover:text-white">
                              <Icon size={18} />
                            </div>
                            <h4 className="mt-3 text-sm font-semibold text-white">
                              {card.title}
                            </h4>
                            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                              {card.description}
                            </p>
                          </div>
                          <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-400">
                            Ask AI <ArrowRight size={12} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Active Chat Messages */
              <div className="space-y-5">
                {messages.map((msg, index) => {
                  const isUser = msg.role === "user";
                  const msgKey = msg._id || `${msg.role}-${index}`;

                  if (isUser) {
                    return (
                      <div key={msgKey} className="flex justify-end">
                        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-br-sm bg-blue-600 px-4 py-3 text-sm text-white shadow-lg">
                          <div className="whitespace-pre-wrap leading-relaxed break-words">
                            {msg.content}
                          </div>
                          {msg.createdAt && (
                            <div className="mt-1.5 text-right text-[10px] text-blue-100/80">
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit"
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msgKey} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-600/20 text-blue-400">
                        <Bot size={17} />
                      </div>

                      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900/90 px-4 py-3.5 sm:px-5 sm:py-4">
                        <MarkdownRenderer content={msg.content} />

                        <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] text-slate-500">
                          <div className="flex items-center gap-2">
                            <span>Gemini AI Mentor</span>
                            {msg.modelUsed && (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                                {msg.modelUsed}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msgKey, msg.content)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
                          >
                            {copiedMsgId === msgKey ? (
                              <>
                                <Check size={12} className="text-emerald-400" />
                                <span className="text-emerald-400">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Gemini Loading Animation */}
                {sending && (
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-600/20 text-blue-400">
                      <Bot size={17} />
                    </div>
                    <div className="rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900/90 px-4 py-3.5">
                      <div className="flex items-center gap-2.5 text-sm text-slate-300">
                        <span className="flex gap-1">
                          <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.3s]" />
                          <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.15s]" />
                          <span className="h-2 w-2 rounded-full bg-blue-400 animate-bounce" />
                        </span>
                        <span>Analyzing your profile &amp; generating personalized guidance...</span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}

            {/* Error Banner with Retry */}
            {errorBanner && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                <div className="flex items-center gap-2.5">
                  <AlertCircle size={18} className="text-red-400 shrink-0" />
                  <span>{errorBanner}</span>
                </div>
                {failedPrompt && (
                  <button
                    type="button"
                    onClick={handleRetryFailed}
                    disabled={sending}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/20 border border-red-400/40 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500/30 transition"
                  >
                    <RefreshCw size={13} />
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Optional Job Description Paste Panel */}
        {jdHelperOpen && (
          <div className="border-t border-slate-800 bg-slate-900/95 px-4 py-4 sm:px-6">
            <form
              onSubmit={handleAnalyzeJdSubmit}
              className="mx-auto max-w-4xl space-y-3 rounded-2xl border border-blue-500/30 bg-slate-950/80 p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ClipboardList size={16} className="text-blue-400" />
                  Analyze a Company Job Description
                </div>
                <button
                  type="button"
                  onClick={() => setJdHelperOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X size={16} />
                </button>
              </div>

              <input
                type="text"
                value={jdCompanyRole}
                onChange={(e) => setJdCompanyRole(e.target.value)}
                placeholder="Company & Role (optional, e.g., TCS Software Developer / Infosys Specialist Programmer)"
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500"
              />

              <textarea
                rows={4}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste the complete job description here..."
                className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-slate-500"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setJdHelperOpen(false)}
                  className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!jdText.trim() || sending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                >
                  <Sparkles size={14} />
                  Compare with My Profile
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Bottom Message Input Bar */}
        <footer className="border-t border-slate-800 bg-slate-950 px-4 py-3.5 sm:px-6">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-end gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/90 p-2.5 focus-within:border-blue-500/60 transition">
              <button
                type="button"
                onClick={() => setJdHelperOpen((v) => !v)}
                title="Paste a Job Description"
                className={`shrink-0 rounded-xl p-2.5 transition ${
                  jdHelperOpen
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:text-white"
                }`}
              >
                <ClipboardList size={18} />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your resume, missing skills, projects, interviews, or paste a job description..."
                className="max-h-44 flex-1 resize-none border-0 bg-transparent px-1 py-2 text-sm text-white placeholder:text-slate-500 focus:ring-0 focus:shadow-none"
              />

              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputValue.trim() || sending}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-40"
              >
                <Send size={16} />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>

            <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-slate-500">
              <span>Press Enter to send • Shift + Enter for new line</span>
              <span>{inputValue.length} / 12000</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Manual Skills Modal (Case B) */}
      <ManualProfileModal
        open={manualModalOpen}
        initialProfile={contextStatus?.manualProfile}
        defaultTargetRole={contextStatus?.targetRole || ""}
        saving={savingManual}
        onClose={() => setManualModalOpen(false)}
        onSave={handleSaveManualProfile}
      />

      {/* Confirm Clear Current Conversation */}
      <ConfirmModal
        open={confirmClearCurrentOpen}
        title="Clear this conversation?"
        message="This will permanently delete all messages in the current conversation."
        onConfirm={handleClearCurrentConversation}
        onCancel={() => setConfirmClearCurrentOpen(false)}
      />

      {/* Confirm Clear All Conversations */}
      <ConfirmModal
        open={confirmClearAllOpen}
        title="Clear all chat history?"
        message="This will permanently delete all of your AI Career Assistant conversations."
        onConfirm={handleClearAllConversations}
        onCancel={() => setConfirmClearAllOpen(false)}
      />
    </div>
  );
}
