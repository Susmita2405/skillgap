import React, { useEffect, useState } from "react";
import {
  X,
  Plus,
  Sparkles,
  Save,
  GraduationCap,
  Code2,
  Wrench,
  FolderGit2,
  Award,
  Briefcase,
  Target,
  Trash2,
  Loader2
} from "lucide-react";

const SUGGESTIONS = {
  programmingLanguages: ["JavaScript", "Python", "Java", "C++", "TypeScript", "SQL", "C"],
  frameworks: ["React", "Node.js", "Express.js", "Next.js", "Tailwind CSS", "Spring Boot", "Django"],
  technicalSkills: ["HTML", "CSS", "MongoDB", "REST API", "DSA", "OOP", "System Design", "DBMS"],
  tools: ["Git", "GitHub", "VS Code", "Postman", "Docker", "AWS", "Linux", "Figma"]
};

function TagInput({
  label,
  icon: Icon,
  placeholder,
  values,
  onChange,
  suggestions = []
}) {
  const [input, setInput] = useState("");

  const addValues = (rawText) => {
    const items = rawText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!items.length) return;

    const existingLower = new Set(values.map((v) => v.toLowerCase()));
    const next = [...values];
    for (const item of items) {
      if (!existingLower.has(item.toLowerCase())) {
        existingLower.add(item.toLowerCase());
        next.push(item);
      }
    }
    onChange(next);
    setInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addValues(input);
    }
  };

  const removeItem = (idx) => {
    onChange(values.filter((_, i) => i !== idx));
  };

  const unusedSuggestions = suggestions.filter(
    (s) => !values.some((v) => v.toLowerCase() === s.toLowerCase())
  );

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
        {Icon && <Icon size={14} className="text-blue-400" />}
        <span>{label}</span>
      </label>

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500"
        />
        <button
          type="button"
          onClick={() => addValues(input)}
          disabled={!input.trim()}
          className="inline-flex items-center gap-1 rounded-xl border border-blue-500/30 bg-blue-600/20 px-3.5 py-2 text-xs font-semibold text-blue-300 transition hover:bg-blue-600/30 disabled:opacity-40"
        >
          <Plus size={14} />
          Add
        </button>
      </div>

      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {values.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/15 px-2.5 py-1 text-xs font-medium text-blue-200"
            >
              {item}
              <button
                type="button"
                onClick={() => removeItem(idx)}
                aria-label={`Remove ${item}`}
                className="text-blue-300/70 hover:text-white"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}

      {unusedSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-slate-500">Quick add:</span>
          {unusedSuggestions.slice(0, 6).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addValues(s)}
              className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-400 transition hover:border-blue-500/40 hover:text-blue-300"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const EMPTY_FORM = {
  education: "",
  branch: "",
  targetRole: "",
  careerInterests: "",
  technicalSkills: [],
  programmingLanguages: [],
  frameworks: [],
  tools: [],
  projects: [],
  certifications: [],
  experience: ""
};

export default function ManualProfileModal({
  open,
  initialProfile,
  defaultTargetRole = "",
  saving = false,
  onClose,
  onSave
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [projectDraft, setProjectDraft] = useState({
    name: "",
    technologiesText: "",
    description: ""
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (initialProfile) {
      setForm({
        education: initialProfile.education || "",
        branch: initialProfile.branch || "",
        targetRole: initialProfile.targetRole || defaultTargetRole || "",
        careerInterests: initialProfile.careerInterests || "",
        technicalSkills: Array.isArray(initialProfile.technicalSkills)
          ? initialProfile.technicalSkills
          : [],
        programmingLanguages: Array.isArray(initialProfile.programmingLanguages)
          ? initialProfile.programmingLanguages
          : [],
        frameworks: Array.isArray(initialProfile.frameworks)
          ? initialProfile.frameworks
          : [],
        tools: Array.isArray(initialProfile.tools) ? initialProfile.tools : [],
        projects: Array.isArray(initialProfile.projects) ? initialProfile.projects : [],
        certifications: Array.isArray(initialProfile.certifications)
          ? initialProfile.certifications
          : [],
        experience: initialProfile.experience || ""
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        targetRole: defaultTargetRole || ""
      });
    }
  }, [open, initialProfile, defaultTargetRole]);

  if (!open) return null;

  const handleAddProject = () => {
    const name = projectDraft.name.trim();
    const description = projectDraft.description.trim();
    const technologies = projectDraft.technologiesText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    if (!name && !description) return;

    setForm((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          name: name || "Student Project",
          description,
          technologies
        }
      ]
    }));
    setProjectDraft({ name: "", technologiesText: "", description: "" });
  };

  const handleRemoveProject = (index) => {
    setForm((prev) => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index)
    }));
  };

  const validateAndSubmit = async (analyzeNow) => {
    setError("");
    const hasAnySkill =
      form.technicalSkills.length > 0 ||
      form.programmingLanguages.length > 0 ||
      form.frameworks.length > 0 ||
      form.tools.length > 0;

    if (!form.education.trim() && !form.targetRole.trim() && !hasAnySkill) {
      setError("Please provide at least your education, target role, or some skills.");
      return;
    }

    // Include any unsaved project draft automatically if filled
    let finalProjects = form.projects;
    if (projectDraft.name.trim() || projectDraft.description.trim()) {
      finalProjects = [
        ...form.projects,
        {
          name: projectDraft.name.trim() || "Student Project",
          description: projectDraft.description.trim(),
          technologies: projectDraft.technologiesText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        }
      ];
    }

    await onSave(
      {
        ...form,
        projects: finalProjects
      },
      analyzeNow
    );
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-sm">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4 sm:px-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-medium text-blue-300 mb-1.5">
              <Sparkles size={12} />
              No Resume Required
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Enter Your Skills &amp; Background Manually
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-400">
              Share your education, skills, projects, and target role so Gemini can personalize your career guidance.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {/* Education & Target Role */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <GraduationCap size={14} className="text-blue-400" />
                Current Education / Degree
              </label>
              <input
                type="text"
                value={form.education}
                onChange={(e) => setForm((p) => ({ ...p, education: e.target.value }))}
                placeholder="e.g., B.Tech, BCA, MCA, B.Sc"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <GraduationCap size={14} className="text-blue-400" />
                Branch / Specialization
              </label>
              <input
                type="text"
                value={form.branch}
                onChange={(e) => setForm((p) => ({ ...p, branch: e.target.value }))}
                placeholder="e.g., CSE, IT, Data Science, ECE"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Target size={14} className="text-blue-400" />
                Target Job Role
              </label>
              <input
                type="text"
                value={form.targetRole}
                onChange={(e) => setForm((p) => ({ ...p, targetRole: e.target.value }))}
                placeholder="e.g., Full Stack Developer, TCS Ninja/Digital"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Sparkles size={14} className="text-blue-400" />
                Career Interests
              </label>
              <input
                type="text"
                value={form.careerInterests}
                onChange={(e) => setForm((p) => ({ ...p, careerInterests: e.target.value }))}
                placeholder="e.g., Web Apps, Cloud, AI/ML, Backend Systems"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Skills sections */}
          <TagInput
            label="Programming Languages"
            icon={Code2}
            placeholder="Type a language (e.g., JavaScript, Python) and press Enter"
            values={form.programmingLanguages}
            onChange={(val) => setForm((p) => ({ ...p, programmingLanguages: val }))}
            suggestions={SUGGESTIONS.programmingLanguages}
          />

          <TagInput
            label="Frameworks & Technologies"
            icon={Code2}
            placeholder="Type a framework (e.g., React, Node.js, Express) and press Enter"
            values={form.frameworks}
            onChange={(val) => setForm((p) => ({ ...p, frameworks: val }))}
            suggestions={SUGGESTIONS.frameworks}
          />

          <TagInput
            label="Technical Skills & Core Concepts"
            icon={Code2}
            placeholder="e.g., HTML, CSS, MongoDB, SQL, DSA, REST API"
            values={form.technicalSkills}
            onChange={(val) => setForm((p) => ({ ...p, technicalSkills: val }))}
            suggestions={SUGGESTIONS.technicalSkills}
          />

          <TagInput
            label="Tools & Platforms"
            icon={Wrench}
            placeholder="e.g., Git, GitHub, Docker, Postman, AWS"
            values={form.tools}
            onChange={(val) => setForm((p) => ({ ...p, tools: val }))}
            suggestions={SUGGESTIONS.tools}
          />

          {/* Projects */}
          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <FolderGit2 size={14} className="text-blue-400" />
              Projects (Optional)
            </label>

            {form.projects.length > 0 && (
              <div className="space-y-2">
                {form.projects.map((proj, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">{proj.name}</div>
                      {proj.technologies?.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {proj.technologies.map((t, tIdx) => (
                            <span
                              key={tIdx}
                              className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[11px] text-blue-300"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                      {proj.description && (
                        <p className="mt-1 text-xs text-slate-400">{proj.description}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveProject(idx)}
                      className="text-slate-400 hover:text-red-400 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={projectDraft.name}
                onChange={(e) => setProjectDraft((p) => ({ ...p, name: e.target.value }))}
                placeholder="Project name (e.g., E-Commerce MERN App)"
                className="rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500"
              />
              <input
                type="text"
                value={projectDraft.technologiesText}
                onChange={(e) =>
                  setProjectDraft((p) => ({ ...p, technologiesText: e.target.value }))
                }
                placeholder="Tech used (comma-separated: React, Node.js)"
                className="rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={projectDraft.description}
                onChange={(e) =>
                  setProjectDraft((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Short description of what you built"
                className="flex-1 rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={handleAddProject}
                disabled={!projectDraft.name.trim() && !projectDraft.description.trim()}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              >
                <Plus size={14} />
                Add Project
              </button>
            </div>
          </div>

          {/* Certifications */}
          <TagInput
            label="Certifications (Optional)"
            icon={Award}
            placeholder="e.g., AWS Cloud Practitioner, Meta Front-End"
            values={form.certifications}
            onChange={(val) => setForm((p) => ({ ...p, certifications: val }))}
          />

          {/* Experience */}
          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Briefcase size={14} className="text-blue-400" />
              Work Experience / Internship (Optional)
            </label>
            <textarea
              rows={2}
              value={form.experience}
              onChange={(e) => setForm((p) => ({ ...p, experience: e.target.value }))}
              placeholder="e.g., 2-month Web Development Intern at XYZ Startup (built REST APIs in Node.js), or leave blank if fresher."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 bg-slate-900/95 px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => validateAndSubmit(false)}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2.5 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20 disabled:opacity-50"
          >
            <Save size={16} />
            Save Skills
          </button>

          <button
            type="button"
            onClick={() => validateAndSubmit(true)}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Save &amp; Analyze with AI
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
