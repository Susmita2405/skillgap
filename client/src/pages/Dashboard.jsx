import { useEffect, useState } from "react";
import React from "react";
import {
  Link,
  useNavigate,
  useLocation
} from "react-router-dom";
import { getDashboard } from "../services/dashboardService";
import "./Dashboard.css";
import api from "../services/api";
import {
  getSkillGapForRole,
  generateSkillGap
} from "../services/skillGapService";


import {
  Layers3,
  Plus,
  FileText,
  ArrowUpRight,
  Bot,
  Sparkles,
  CheckCircle2,
  Compass,
  FolderKanban,
  TrendingUp,
} from "lucide-react";


const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =========================
  // TARGET ROLE STATE
  // =========================

const [targetRole, setTargetRole] = useState(
  localStorage.getItem("targetRole") || ""
);
  const [roles, setRoles] = useState([]);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [savingRole, setSavingRole] = useState(false);
  const [skillGap, setSkillGap] = useState(null);
const [skillGapLoading, setSkillGapLoading] =
  useState(true);

  // =========================
  // CUSTOM ROLE STATE
  // =========================

  const [showCustomRole, setShowCustomRole] = useState(false);
  const [customRole, setCustomRole] = useState("");
  const [skillFilter, setSkillFilter] = useState("all");
  const [showAllSkills, setShowAllSkills] = useState(false);

// =========================
// LOAD DASHBOARD
// =========================

useEffect(() => {
  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getDashboard();

      const dashboardData = response.data;

      setDashboard(dashboardData);

      if (dashboardData?.skillGap) {
        setSkillGap(dashboardData.skillGap);
      }

      // Get target role from backend
      const currentRole = dashboardData?.user?.targetRole;

      const roleName =
        currentRole?.name ||
        currentRole?.title ||
        currentRole ||
        "";

      setTargetRole(roleName);

      if (roleName) {
        localStorage.setItem(
          "targetRole",
          roleName
        );
      }

    } catch (error) {
      console.error(
        "Failed to load dashboard:",
        error
      );

      setError(
        error.response?.data?.message ||
          "Unable to load dashboard"
      );
    } finally {
      setLoading(false);
    }
  };

  loadDashboard();
}, []);


// =========================
// LOAD AVAILABLE ROLES
// =========================

useEffect(() => {
  const loadRoles = async () => {
    try {
      const response = await api.get("/careers");

      console.log(
        "AVAILABLE ROLES:",
        response.data
      );

      setRoles(
        response.data?.data || []
      );

    } catch (err) {
      console.error(
        "Failed to load roles:",
        err
      );
    }
  };

  loadRoles();
}, []);


// =========================
// SELECT EXISTING ROLE
// =========================

const handleRoleSelect = async (role) => {
  if (!role?._id) {
    setError("Invalid target role selected.");
    return;
  }

  try {
    setSavingRole(true);
    setError("");

    const roleRes = await api.put(
      "/auth/target-role",
      {
        targetRole: role._id
      }
    );

    if (roleRes.data?.skillGap) {
      setSkillGap(roleRes.data.skillGap);
    }

    const selectedRole =
      role.name ||
      role.title ||
      role.slug ||
      "";

    console.log(
      "ROLE SELECTED:",
      selectedRole
    );

    // Header / Career Track
    setTargetRole(selectedRole);

    // Local storage should contain NAME, NOT ObjectId
    localStorage.setItem(
      "targetRole",
      selectedRole
    );

    // IMPORTANT:
    // Update dashboard with the complete Role object
    setDashboard((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        targetRole: role
      }
    }));

    setShowCustomRole(false);
    setCustomRole("");
    setShowRoleMenu(false);

  } catch (err) {
    console.error(
      "Failed to update target role:",
      err
    );

    setError(
      err.response?.data?.message ||
      "Unable to update target role"
    );

  } finally {
    setSavingRole(false);
  }
};


// =========================
// SAVE CUSTOM ROLE
// =========================

const handleCustomRoleSave = async () => {
  const cleanedRole =
    customRole.trim();

  if (!cleanedRole) {
    setError(
      "Please enter your career name."
    );
    return;
  }

  try {
    setSavingRole(true);
    setError("");

    const response =
      await api.put(
        "/auth/custom-target-role",
        {
          customRole: cleanedRole,
        }
      );

    if (response.data?.skillGap) {
      setSkillGap(response.data.skillGap);
    }

    const savedRole =
      response.data?.user?.targetRole ||
      response.data?.role;

    const selectedRole =
      savedRole?.name ||
      cleanedRole;

    const generatedSlug =
      savedRole?.slug ||
      selectedRole
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "");

    // Update Career Track
    setTargetRole(selectedRole);

    localStorage.setItem(
      "targetRole",
      selectedRole
    );

    // IMPORTANT:
    // Update dashboard target role too
    setDashboard((prev) => ({
      ...prev,

      user: {
        ...prev.user,

        targetRole: {
          ...savedRole,

          name: selectedRole,
          slug: generatedSlug,
        },
      },
    }));

    setShowCustomRole(false);
    setCustomRole("");
    setShowRoleMenu(false);

  } catch (err) {
    console.error(
      "Failed to save custom role:",
      err
    );

    setError(
      err.response?.data?.message ||
        "Unable to save your career"
    );

  } finally {
    setSavingRole(false);
  }
};


// ==================================================
// AUTOMATIC SKILL GAP GENERATION
// ==================================================
//
// Dashboard opens
//       ↓
// Target Role
//       +
// My Skills
//       +
// Resume Analysis
//       +
// GitHub Analysis
//       ↓
// Gemini generates combined Skill Gap
//
// This runs automatically whenever the target role
// changes or Dashboard is opened.
// ==================================================

useEffect(() => {

  const refreshSkillGap = async () => {

    if (!dashboard) {
      return;
    }

    const currentRole =
      dashboard?.user?.targetRole;

    const roleSlug =
      currentRole?.slug;

    if (!roleSlug) {

      setSkillGap(null);
      setSkillGapLoading(false);

      return;
    }

    try {

      setSkillGapLoading(true);

      console.log(
        "Refreshing skill gap for:",
        roleSlug
      );

      const response =
        await generateSkillGap(
          roleSlug
        );

      const freshSkillGap =
        response?.data || null;

      console.log(
        "FRESH SKILL GAP:",
        freshSkillGap
      );

      setSkillGap(
        freshSkillGap
      );

      setDashboard((previous) => ({
        ...previous,
        skillGap:
          freshSkillGap
      }));

    } catch (error) {

      console.error(
        "Automatic skill gap generation failed:",
        error
      );

      setSkillGap(null);

    } finally {

      setSkillGapLoading(false);

    }
  };

  refreshSkillGap();

}, [
  dashboard?.user?.targetRole?.slug,
  location.pathname
]);


  // =========================
  // LOADING
  // =========================

  if (loading) {
    return (
      <div className="dashboard-state">
        <div className="state-loader">

          <div className="loader-ring"></div>

          <p>
            Loading your career dashboard...
          </p>

        </div>
      </div>
    );
  }
  /*
|--------------------------------------------------------------------------
| AUTOMATIC SKILL GAP GENERATION
|--------------------------------------------------------------------------
|
| Every time Dashboard opens:
|
| Target Role
| +
| My Skills
| +
| Resume Analysis
| +
| GitHub Analysis
|
| are combined again.
|--------------------------------------------------------------------------
*/



  // =========================
  // ERROR
  // =========================

  if (error) {
    return (
      <div className="dashboard-state">

        <div className="state-card">

          <div className="state-icon error-icon">
            !
          </div>

          <h2>
            Something went wrong
          </h2>

          <p>
            {error}
          </p>

          <button
            className="state-button"
            onClick={() =>
              window.location.reload()
            }
          >
            Try Again
          </button>

        </div>

      </div>
    );
  }

  if (!dashboard) {
    return null;
  }

  // =========================
  // DASHBOARD DATA
  // =========================

  const user = dashboard.user;

  

  const roadmap =
    dashboard.roadmap;


  const progress =
    dashboard.progress || {};

  const recommendations =
    dashboard.recommendations
      ?.recommendations || [];



  // =========================
  // METRICS
  // =========================

  const readinessScore =
    skillGap?.readinessScore ?? 0;

  const overallProgress = Math.max(
    Number(skillGap?.overallProgress || 0),
    Number(skillGap?.readinessScore || 0),
    Number(progress?.overallProgress || 0)
  );

  const roadmapProgress =
    progress?.roadmapProgress ?? 0;

  const strongSkills =
    skillGap?.strongSkills || [];

  const moderateSkills =
    skillGap?.moderateSkills || [];

  const missingSkills =
    skillGap?.missingSkills || [];

  const strongCount =
    skillGap?.skillCounts?.strong ?? strongSkills.length ?? 0;

  const moderateCount =
    skillGap?.skillCounts?.moderate ?? moderateSkills.length ?? 0;

  const missingCount =
    skillGap?.skillCounts?.missing ?? missingSkills.length ?? 0;

  // =========================
  // ROLE SLUG
  // =========================

  const targetRoleSlug =
  user?.targetRole?.slug ||
  (targetRole
    ? targetRole
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")
    : "");

  // =========================
  // HELPERS
  // =========================

  const getReadinessLabel = (score) => {
    if (score >= 80) return "Excellent";
    if (score >= 60) return "Good";
    if (score >= 40) return "Getting there";

    return "Needs attention";
  };

  const getProgressLabel = (score) => {
    if (score >= 80) return "Almost there";
    if (score >= 50) return "Great progress";
    if (score > 0) return "Keep going";

    return "Just getting started";
  };

  // =========================
  // NORMAL ROLES
  // =========================

  const defaultRoleNames = [
    "Frontend Developer",
    "Backend Developer",
    "Full Stack Developer",
    "Data Analyst",
    "Data Scientist",
    "DevOps Engineer",
    "UI/UX Designer",
  ];

  // =========================
  // UI DERIVED HELPERS (display only)
  // =========================

  const skillGapUrl = targetRoleSlug
    ? `/skill-gap?role=${encodeURIComponent(targetRoleSlug)}`
    : "/skill-gap";

  const knownSkillsPreview = Array.from(
    new Set([
      ...strongSkills,
      ...moderateSkills,
      ...(Array.isArray(user?.currentSkills) ? user.currentSkills : [])
    ])
  ).filter(Boolean);

  const totalCategorizedSkills =
    strongSkills.length + moderateSkills.length + missingSkills.length;

  const strongPct = totalCategorizedSkills
    ? Math.round((strongSkills.length / totalCategorizedSkills) * 100)
    : 0;
  const moderatePct = totalCategorizedSkills
    ? Math.round((moderateSkills.length / totalCategorizedSkills) * 100)
    : 0;
  const missingPct = totalCategorizedSkills
    ? Math.max(0, 100 - strongPct - moderatePct)
    : 0;

  const roadmapMilestones = (() => {
    if (Array.isArray(roadmap?.items) && roadmap.items.length > 0) {
      return roadmap.items.slice(0, 3).map((item, idx) => ({
        id: item._id || idx,
        title: item.title,
        meta:
          item.weekStart && item.weekEnd
            ? `Weeks ${item.weekStart}–${item.weekEnd}`
            : item.status || "Planned",
        completed: Boolean(item.completed || item.status === "Completed"),
        inProgress: item.status === "In Progress"
      }));
    }
    if (Array.isArray(roadmap?.phases) && roadmap.phases.length > 0) {
      return roadmap.phases.slice(0, 3).map((phase, idx) => ({
        id: idx,
        title: phase.title,
        meta: phase.duration || `Phase ${phase.phaseNumber || idx + 1}`,
        completed: false,
        inProgress: idx === 0
      }));
    }
    return [];
  })();

  const skillGroupsToShow = [
    {
      key: "missing",
      label: "Missing Skills",
      hint: "Focus on these next to close role gaps",
      items: missingSkills,
      dotClass: "missing-dot",
      pillClass: "missing-pill",
      emptyText: "All required target skills are covered."
    },
    {
      key: "strong",
      label: "Strong Skills",
      hint: "Evidenced across your profile & resume",
      items: strongSkills,
      dotClass: "strong-dot",
      pillClass: "strong-pill",
      emptyText: "Add skills or analyze your resume to verify strengths."
    },
    {
      key: "moderate",
      label: "Moderate Skills",
      hint: "Present, but worth deepening with projects",
      items: moderateSkills,
      dotClass: "moderate-dot",
      pillClass: "moderate-pill",
      emptyText: "No intermediate skills flagged right now."
    }
  ].filter((group) => skillFilter === "all" || skillFilter === group.key);

  // =========================
  // UI
  // =========================

  const renderSkillBadges = (items, pillClass, emptyText) => {
    if (!items || items.length === 0) {
      return <p className="empty-skill">{emptyText}</p>;
    }
    const limit = showAllSkills ? items.length : 8;
    const visible = items.slice(0, limit);
    return (
      <div className="skill-list">
        {visible.map((skill) => (
          <span key={skill} className={`skill-pill ${pillClass}`}>
            {skill}
          </span>
        ))}
        {items.length > 8 && (
          <button
            type="button"
            className="skill-more-link"
            onClick={() => setShowAllSkills((v) => !v)}
          >
            {showAllSkills ? "Show less" : `+${items.length - 8} more`}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="sp-dashboard">
      <main className="sp-shell">

        {/* ==================================================
            WELCOME HEADER + TARGET ROLE & PRIMARY ACTIONS
            ================================================== */}
        <section className="sp-welcome-section">
          <div className="sp-welcome-copy">
            <h1 className="sp-hero-title">
              Welcome back,{" "}
              <span className="sp-hero-name">
                {user?.name || "Student"}
              </span>
            </h1>
            <p className="sp-hero-subtitle">
              {targetRole
                ? `Building toward ${targetRole}. Review your readiness, close remaining skill gaps, and turn knowledge into real projects.`
                : "Choose your target career role to unlock personalized skill-gap tracking, roadmaps, and AI mentoring."}
            </p>
          </div>

          <div className="sp-hero-controls">
            <div className="target-role-wrapper">
              <button
                type="button"
                className="sp-role-selector"
                onClick={() => {
                  setShowRoleMenu(!showRoleMenu);
                  setShowCustomRole(false);
                }}
                disabled={savingRole}
              >
                <span className="sp-role-kicker">TARGET ROLE</span>
                <span className="sp-role-current">
                  {targetRole || "Choose role"}
                  <span className="role-chevron">{showRoleMenu ? "▲" : "▼"}</span>
                </span>
              </button>

              {showRoleMenu && (
                <div className="target-role-menu">
                  <div className="target-role-menu-title">Choose your career</div>

                  {defaultRoleNames.map((roleName) => {
                    const role = roles.find((item) => item.name === roleName);
                    return (
                      <button
                        key={roleName}
                        type="button"
                        className={`target-role-option ${
                          targetRole === roleName ? "active" : ""
                        }`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (!role) {
                            setError(`${roleName} is not available in the backend.`);
                            return;
                          }
                          handleRoleSelect(role);
                        }}
                        disabled={savingRole}
                      >
                        <span>{roleName}</span>
                        {targetRole === roleName && <span>✓</span>}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    className={`target-role-option ${showCustomRole ? "active" : ""}`}
                    onClick={() => setShowCustomRole(!showCustomRole)}
                    disabled={savingRole}
                  >
                    <span>Other</span>
                    {showCustomRole && <span>✓</span>}
                  </button>

                  {showCustomRole && (
                    <div className="custom-role-box">
                      <input
                        type="text"
                        value={customRole}
                        onChange={(e) => setCustomRole(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleCustomRoleSave();
                        }}
                        placeholder="Enter your career..."
                        maxLength={80}
                        autoFocus
                        disabled={savingRole}
                      />
                      <button
                        type="button"
                        className="custom-role-save"
                        onClick={handleCustomRoleSave}
                        disabled={savingRole || !customRole.trim()}
                      >
                        {savingRole ? "Saving..." : "Save"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link to="/assessment" className="sp-btn-primary">
              <span>Take Assessment</span>
              <ArrowUpRight size={15} />
            </Link>

            <Link to="/ai-assistant" className="sp-btn-ai">
              <Bot size={15} />
              <span>AI Career Assistant</span>
            </Link>
          </div>
        </section>

        {/* ==================================================
            CORE 2-COLUMN WORKSPACE:
            LEFT: CAREER READINESS + MY SKILL GAP
            RIGHT: CAREER ROADMAP TIMELINE
            ================================================== */}
        <section className="sp-core-grid">
          <div className="sp-core-left">
            {/* Card 1: Career Readiness & Overall Progress */}
            <article className="sp-card sp-readiness-card">
              <div
                className="sp-readiness-ring"
                style={{ "--progress": `${Math.min(readinessScore, 100)}%` }}
              >
                <div className="sp-readiness-inner">
                  <strong>{readinessScore}%</strong>
                  <span>READINESS</span>
                </div>
              </div>

              <div className="sp-readiness-body">
                <div className="sp-card-top-row">
                  <h2>Career Readiness</h2>
                  <Link to="/progress" className="sp-inline-link">
                    Overall Progress <ArrowUpRight size={13} />
                  </Link>
                </div>

                <p className="sp-readiness-summary">
                  Overall Progress: <strong>{overallProgress}%</strong> ({getProgressLabel(overallProgress)}) • Career Readiness:{" "}
                  <span className="sp-status-highlight">
                    {getReadinessLabel(readinessScore)}
                  </span>
                </p>

                <div className="sp-readiness-meta-row">
                  <span className="sp-gap-count">
                    <Sparkles size={13} />
                    {missingSkills.length} {missingSkills.length === 1 ? "gap" : "gaps"} to close
                  </span>
                  <span className="sp-meta-sep">•</span>
                  <span className="sp-strong-count">
                    <TrendingUp size={13} />
                    {strongSkills.length} strong skills
                  </span>
                </div>
              </div>
            </article>

            {/* Card 2: My Skill Gap */}
            <article className="sp-card sp-skillgap-card">
              <div className="sp-card-header-row">
                <div>
                  <h2>My Skill Gap</h2>
                  {totalCategorizedSkills > 0 && (
                    <div className="sp-mini-dist-wrap">
                      <div className="sp-distribution-bar" aria-label="Skill readiness distribution">
                        {strongPct > 0 && (
                          <div
                            className="sp-dist-segment sp-dist-strong"
                            style={{ width: `${strongPct}%` }}
                            title={`Strong: ${strongSkills.length}`}
                          />
                        )}
                        {moderatePct > 0 && (
                          <div
                            className="sp-dist-segment sp-dist-moderate"
                            style={{ width: `${moderatePct}%` }}
                            title={`Moderate: ${moderateSkills.length}`}
                          />
                        )}
                        {missingPct > 0 && (
                          <div
                            className="sp-dist-segment sp-dist-missing"
                            style={{ width: `${missingPct}%` }}
                            title={`Missing: ${missingSkills.length}`}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="sp-skillgap-actions">
                  <div className="sp-filter-tabs" role="tablist" aria-label="Skill filter">
                    {[
                      { id: "all", label: "All" },
                      { id: "missing", label: `Missing (${missingSkills.length})` },
                      { id: "strong", label: `Strong (${strongSkills.length})` },
                      { id: "moderate", label: `Mod (${moderateSkills.length})` }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={skillFilter === tab.id}
                        className={`sp-filter-tab ${skillFilter === tab.id ? "active" : ""}`}
                        onClick={() => setSkillFilter(tab.id)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <Link to={skillGapUrl} className="sp-inline-link">
                    Explore All <ArrowUpRight size={13} />
                  </Link>
                </div>
              </div>

              {skillFilter === "all" ? (
                <>
                  <div className="sp-skill-split">
                    <div className="sp-skill-col">
                      <h3 className="sp-skill-col-title is-missing">
                        Missing Skills ({missingSkills.length})
                      </h3>
                      {renderSkillBadges(
                        missingSkills,
                        "missing-pill",
                        "No missing skills detected."
                      )}
                    </div>

                    <div className="sp-skill-col-divider" aria-hidden="true" />

                    <div className="sp-skill-col">
                      <h3 className="sp-skill-col-title is-strong">
                        Strong Skills ({strongSkills.length})
                      </h3>
                      {renderSkillBadges(
                        strongSkills,
                        "strong-pill",
                        "Add skills or analyze resume to verify strengths."
                      )}
                    </div>
                  </div>

                  {moderateSkills.length > 0 && (
                    <div className="sp-moderate-strip">
                      <h3 className="sp-skill-col-title is-moderate">
                        Moderate Skills ({moderateSkills.length})
                      </h3>
                      {renderSkillBadges(moderateSkills, "moderate-pill", "")}
                    </div>
                  )}
                </>
              ) : (
                <div className="sp-skill-filtered">
                  {skillGroupsToShow.map((group) => (
                    <div key={group.key} className="sp-skill-col">
                      <h3 className={`sp-skill-col-title is-${group.key}`}>
                        {group.label} ({group.items.length})
                      </h3>
                      {renderSkillBadges(group.items, group.pillClass, group.emptyText)}
                    </div>
                  ))}
                </div>
              )}
            </article>
          </div>

          {/* Right Column: Vertical Career Roadmap Timeline */}
          <article className="sp-card sp-roadmap-card">
            <div className="sp-roadmap-head">
              <div>
                <h2 className="sp-roadmap-heading">
                  {roadmap?.totalWeeks ? `${roadmap.totalWeeks}-Week Career Roadmap` : "Career Roadmap"}
                </h2>
                <div className="sp-roadmap-subrow">
                  <span className="sp-roadmap-title">
                    {roadmap?.title || "Personalized Learning Path"}
                  </span>
                  <span className="sp-roadmap-pct">{roadmapProgress}% complete</span>
                </div>
              </div>

              <Link to="/career-roadmap" className="sp-inline-link">
                Open <ArrowUpRight size={13} />
              </Link>
            </div>

            {roadmap ? (
              <>
                <div className="sp-track-bar sp-roadmap-bar">
                  <div
                    className="sp-track-fill sp-fill-roadmap"
                    style={{ width: `${Math.min(roadmapProgress, 100)}%` }}
                  />
                </div>

                {roadmapMilestones.length > 0 ? (
                  <ol className="sp-milestone-timeline">
                    {roadmapMilestones.map((m, idx) => (
                      <li
                        key={m.id}
                        className={`sp-milestone-step ${
                          m.completed ? "is-done" : m.inProgress ? "is-active" : ""
                        }`}
                      >
                        <span className="sp-step-marker">
                          {m.completed ? "✓" : idx + 1}
                        </span>
                        <div className="sp-step-body">
                          <strong>{m.title}</strong>
                          <span>{m.meta}</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="sp-empty-note">
                    Your roadmap is active. Open the full roadmap to inspect weekly topics and mark milestones complete.
                  </p>
                )}

                <div className="sp-roadmap-footer">
                  <Link to="/career-roadmap" className="sp-btn-outline-full">
                    <span>Continue Learning Roadmap</span>
                    <ArrowUpRight size={15} />
                  </Link>
                </div>
              </>
            ) : (
              <div className="sp-pathway-empty">
                <p>
                  Complete your skill assessment to generate a week-by-week career roadmap tailored to your skill gaps.
                </p>
                <Link to="/career-roadmap" className="sp-btn-primary">
                  <span>Generate Roadmap</span>
                  <ArrowUpRight size={15} />
                </Link>
              </div>
            )}
          </article>
        </section>

        {/* ==================================================
            MY SKILLS & ANALYZE MY RESUME ROW
            ================================================== */}
        <section className="sp-tools-grid">
          <article className="sp-card sp-tool-card">
            <div className="sp-tool-head">
              <div className="sp-tool-title-wrap">
                <span className="sp-col-icon sp-icon-indigo">
                  <Layers3 size={18} />
                </span>
                <div>
                  <h2>My Skills</h2>
                  <p>Manage technologies, tools &amp; concepts you already know</p>
                </div>
              </div>

              <button
                type="button"
                className="sp-btn-subtle"
                onClick={() => navigate("/skills")}
              >
                <Plus size={14} />
                <span>Manage Skills</span>
              </button>
            </div>

            {knownSkillsPreview.length > 0 ? (
              <div className="sp-stack-preview">
                {knownSkillsPreview.slice(0, 7).map((skill) => (
                  <span key={skill} className="sp-stack-chip">
                    {skill}
                  </span>
                ))}
                {knownSkillsPreview.length > 7 && (
                  <Link to="/skills" className="sp-stack-more">
                    +{knownSkillsPreview.length - 7} more
                  </Link>
                )}
              </div>
            ) : (
              <p className="sp-empty-note">
                Add your current skills so your skill-gap analysis and roadmap reflect your actual starting point.
              </p>
            )}
          </article>

          <article className="sp-card sp-tool-card">
            <div className="sp-tool-head">
              <div className="sp-tool-title-wrap">
                <span className="sp-col-icon sp-icon-cyan">
                  <FileText size={18} />
                </span>
                <div>
                  <h2>Analyze My Resume</h2>
                  <p>Get AI-powered ATS insights, strengths &amp; gap feedback</p>
                </div>
              </div>

              <button
                type="button"
                className="sp-btn-subtle-cyan"
                onClick={() => navigate("/resume-analysis")}
              >
                <span>Analyze Resume</span>
                <ArrowUpRight size={14} />
              </button>
            </div>

            <div className="sp-resume-highlights">
              <div className="sp-highlight-point">
                <CheckCircle2 size={14} />
                <span>PDF parsing &amp; ATS score</span>
              </div>
              <div className="sp-highlight-point">
                <CheckCircle2 size={14} />
                <span>Missing role keyword check</span>
              </div>
              <div className="sp-highlight-point">
                <CheckCircle2 size={14} />
                <span>Synced with AI Assistant</span>
              </div>
            </div>
          </article>
        </section>

        {/* ==================================================
            RECOMMENDED PROJECTS (SPACIOUS 2-COLUMN CARDS)
            ================================================== */}
        <section className="sp-projects-section">
          <div className="sp-section-header">
            <h2>Recommended Projects</h2>

            <Link to="/projects" className="sp-inline-link sp-header-action">
              <FolderKanban size={15} />
              <span>Browse All Projects</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          {recommendations.length > 0 ? (
            <div className="sp-projects-grid">
              {recommendations.slice(0, 2).map((item, index) => (
                <article
                  key={item.project?._id || index}
                  className="sp-card sp-project-preview"
                >
                  <div className="sp-project-top">
                    <span className="sp-project-difficulty">
                      {item.project?.difficulty || "INTERMEDIATE"}
                    </span>
                    <span className="sp-project-match">
                      {item.matchScore ?? 0}% match
                    </span>
                  </div>

                  <h3>{item.project?.title || "Recommended Project"}</h3>

                  <p>
                    {item.project?.description ||
                      "A practical portfolio project designed to close key skill gaps and demonstrate proof of work."}
                  </p>

                  <div className="sp-project-foot">
                    <Link to="/projects" className="sp-project-details-link">
                      View project details
                    </Link>
                    <Link to="/projects" className="sp-btn-project">
                      Open Project
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="sp-card sp-projects-empty">
              <p>
                Complete your skill assessment or select a target role to unlock tailored project recommendations.
              </p>
              <Link to="/projects" className="sp-btn-subtle">
                Explore Project Library <ArrowUpRight size={14} />
              </Link>
            </div>
          )}
        </section>

        {/* ==================================================
            QUICK ACCESS STRIP & QUIET FOOTER
            ================================================== */}
        <section className="sp-quick-access" aria-label="Quick Access">
          <span className="sp-qa-label">
            <Compass size={13} />
            Quick Access
          </span>
          <div className="sp-qa-links">
            <Link to="/assessment" className="sp-qa-pill">Take Assessment</Link>
            <Link to="/skills" className="sp-qa-pill">My Skills</Link>
            <Link to="/resume-analysis" className="sp-qa-pill">Analyze My Resume</Link>
            <Link to="/career-roadmap" className="sp-qa-pill">Career Roadmap</Link>
            <Link to="/projects" className="sp-qa-pill">Recommended Projects</Link>
            <Link to="/progress" className="sp-qa-pill">Overall Progress</Link>
            <Link to="/ai-assistant" className="sp-qa-pill">AI Career Assistant</Link>
          </div>
        </section>

        <footer className="dashboard-footer">
          <span>SKILLPATH — STUDENT CAREER PLANNER</span>
          <span className="footer-line"></span>
          <span>BUILD YOUR FUTURE</span>
        </footer>

      </main>
    </div>
  );
};

export default Dashboard;