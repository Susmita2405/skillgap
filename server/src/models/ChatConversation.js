import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true
    },

    content: {
      type: String,
      required: true,
      maxlength: 30000
    },

    modelUsed: {
      type: String,
      default: "",
      trim: true
    },

    contextMode: {
      type: String,
      enum: ["resume", "manual", "general", ""],
      default: ""
    },

    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    _id: true
  }
);

const chatConversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    title: {
      type: String,
      trim: true,
      maxlength: 160,
      default: "New Career Conversation"
    },

    mode: {
      type: String,
      enum: ["auto", "resume", "manual"],
      default: "auto"
    },

    messages: {
      type: [chatMessageSchema],
      default: []
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

chatConversationSchema.index({ user: 1, updatedAt: -1 });

export default mongoose.model("ChatConversation", chatConversationSchema);
