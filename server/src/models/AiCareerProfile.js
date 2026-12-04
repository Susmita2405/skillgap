import mongoose from "mongoose";

const manualProjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ""
    },

    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: ""
    },

    technologies: {
      type: [String],
      default: []
    }
  },
  {
    _id: false
  }
);

const aiCareerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },

    education: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ""
    },

    branch: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ""
    },

    technicalSkills: {
      type: [String],
      default: []
    },

    programmingLanguages: {
      type: [String],
      default: []
    },

    frameworks: {
      type: [String],
      default: []
    },

    tools: {
      type: [String],
      default: []
    },

    projects: {
      type: [manualProjectSchema],
      default: []
    },

    certifications: {
      type: [String],
      default: []
    },

    experience: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: ""
    },

    targetRole: {
      type: String,
      trim: true,
      maxlength: 150,
      default: ""
    },

    careerInterests: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model("AiCareerProfile", aiCareerProfileSchema);
