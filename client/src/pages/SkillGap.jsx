import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  generateSkillGap,
  getLatestSkillGap,
  getSkillGapForRole
} from "../services/skillGapService";

const SkillGap = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const roleParam = searchParams.get("role") || "";
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /*
  |--------------------------------------------------------------------------
  | Load Skill Gap (from URL role, localStorage role, or latest saved)
  |--------------------------------------------------------------------------
  */
  useEffect(() => {
    const loadSkillGap = async () => {
      try {
        setLoading(true);
        setError("");

        const activeRole =
          roleParam || localStorage.getItem("targetRole") || "";

        let response;
        if (activeRole) {
          response = await getSkillGapForRole(activeRole);
        } else {
          response = await getLatestSkillGap();
        }

        const freshAnalysis = response?.data;

        if (!freshAnalysis) {
          setError(
            "Please select your target role from the Dashboard first."
          );
          return;
        }

        setAnalysis(freshAnalysis);
      } catch (err) {
        console.error("Skill gap loading error:", err);

        // Fallback to latest
        try {
          const fallback = await getLatestSkillGap();
          if (fallback?.data) {
            setAnalysis(fallback.data);
            return;
          }
        } catch {
          // ignore fallback error
        }

        setError(
          err.response?.data?.message ||
            "Unable to load skill gap analysis. Please select a target role on the Dashboard."
        );
      } finally {
        setLoading(false);
      }
    };

    loadSkillGap();
  }, [roleParam]);

  /*
  |--------------------------------------------------------------------------
  | Loading
  |--------------------------------------------------------------------------
  */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent px-4">
        <div className="text-center rounded-2xl border border-slate-800 bg-slate-900/80 px-8 py-7 backdrop-blur-xl">
          <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />
          <p className="text-lg font-semibold text-white">
            Analyzing your skill gap...
          </p>
          <p className="text-slate-400 mt-2 text-sm">
            Comparing your skills, resume and GitHub with your target role.
          </p>
        </div>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Error
  |--------------------------------------------------------------------------
  */
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-transparent">
        <div className="text-center max-w-md bg-slate-900/85 p-8 rounded-2xl border border-red-500/25 backdrop-blur-xl shadow-xl">
          <p className="text-red-400 font-medium">{error}</p>
          <button
            onClick={() => navigate("/dashboard")}
            className="mt-5 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-500 transition"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return null;
  }

  const strongList = analysis.strongSkills || [];
  const moderateList = analysis.moderateSkills || [];
  const missingList = analysis.missingSkills || [];
  const readiness = analysis.readinessScore ?? 0;
  const progress = analysis.overallProgress ?? readiness;
  const roleName = analysis.targetRoleName || analysis.targetRole || "Selected Career";

  return (
    <div className="min-h-screen bg-transparent px-4 py-8 text-white">
      <div className="max-w-5xl mx-auto">
        {/* Back button */}
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-6 inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-sm text-slate-300 hover:border-blue-500/40 hover:text-white font-medium transition"
        >
          ← Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-6">
          <p className="text-xs font-semibold tracking-wider text-blue-400 uppercase">
            Career Analysis
          </p>
          <h1 className="text-3xl font-bold mt-1 text-white">
            Your Skill Gap
          </h1>
          <p className="text-slate-400 mt-1.5 text-sm">
            Target role:{" "}
            <span className="font-semibold text-blue-300">{roleName}</span>
          </p>
        </div>

        {/* Career Readiness & Overall Progress Cards */}
        <div className="grid md:grid-cols-2 gap-5 mb-6">
          {/* Readiness Card */}
          <div className="bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-slate-800 p-5 flex flex-col justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Current Status
              </span>
              <p className="text-sm text-slate-300 mt-1">Career Readiness</p>
              <h2 className="text-4xl font-extrabold mt-2 text-white">
                {readiness}%
              </h2>
              <p className="text-slate-400 text-xs mt-1.5">
                Based on your target role, My Skills, resume and GitHub evidence.
              </p>
            </div>
            <div className="mt-4">
              <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 to-purple-400 transition-all duration-700"
                  style={{ width: `${Math.min(readiness, 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Overall Progress Card */}
          <div className="bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-slate-800 p-5 flex flex-col justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Tracked Progress
              </span>
              <p className="text-sm text-slate-300 mt-1">Overall Progress</p>
              <h2 className="text-4xl font-extrabold mt-2 text-white">
                {progress}%
              </h2>
              <p className="text-slate-400 text-xs mt-1.5">
                Unified alignment across all required competencies.
              </p>
            </div>
            <div className="mt-4">
              <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-700"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Three Categories Overview with Lists */}
        <div className="grid md:grid-cols-3 gap-5 mb-6">
          {/* Strong */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-emerald-400 font-bold uppercase tracking-wider">
                Strong Skills
              </p>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {strongList.length}
              </span>
            </div>
            <p className="text-3xl font-extrabold mt-2.5 text-white">
              {strongList.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Skills you already demonstrate well.
            </p>
            <ul className="mt-3.5 space-y-1.5 border-t border-slate-800 pt-3">
              {strongList.length > 0 ? (
                strongList.map((skill) => (
                  <li
                    key={skill}
                    className="text-sm font-medium text-slate-200 flex items-center gap-2"
                  >
                    <span className="text-emerald-400 font-bold">✓</span>
                    <span>{skill}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-slate-500 italic">No strong skills yet</li>
              )}
            </ul>
          </div>

          {/* Moderate */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-amber-400 font-bold uppercase tracking-wider">
                Moderate Skills
              </p>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                {moderateList.length}
              </span>
            </div>
            <p className="text-3xl font-extrabold mt-2.5 text-white">
              {moderateList.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Skills that need more development.
            </p>
            <ul className="mt-3.5 space-y-1.5 border-t border-slate-800 pt-3">
              {moderateList.length > 0 ? (
                moderateList.map((skill) => (
                  <li
                    key={skill}
                    className="text-sm font-medium text-slate-200 flex items-center gap-2"
                  >
                    <span className="text-amber-400 font-bold">~</span>
                    <span>{skill}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-slate-500 italic">No moderate skills</li>
              )}
            </ul>
          </div>

          {/* Missing */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-red-400 font-bold uppercase tracking-wider">
                Missing Skills
              </p>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-500/15 text-red-300 border border-red-500/30">
                {missingList.length}
              </span>
            </div>
            <p className="text-3xl font-extrabold mt-2.5 text-white">
              {missingList.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Skills required for your target role.
            </p>
            <ul className="mt-3.5 space-y-1.5 border-t border-slate-800 pt-3">
              {missingList.length > 0 ? (
                missingList.map((skill) => (
                  <li
                    key={skill}
                    className="text-sm font-medium text-slate-200 flex items-center gap-2"
                  >
                    <span className="text-red-400 font-bold">✗</span>
                    <span>{skill}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-slate-500 italic">No missing skills</li>
              )}
            </ul>
          </div>
        </div>

        {/* Detailed Skill Breakdown with Evidence Source Badges */}
        <div className="bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-slate-800 overflow-hidden mb-6">
          <div className="p-5 border-b border-slate-800">
            <h2 className="text-lg font-bold text-white">Skill Breakdown</h2>
            <p className="text-xs text-slate-400 mt-1">
              Clear breakdown showing evidence origin from My Skills, Resume, and GitHub.
            </p>
          </div>

          <div className="divide-y divide-slate-800/80">
            {analysis.skills?.map((skill) => (
              <div
                key={skill.skillSlug}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4 md:justify-between hover:bg-slate-800/35 transition"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white text-base">
                      {skill.skillName}
                    </h3>
                    {skill.required && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">
                        Required
                      </span>
                    )}
                  </div>

                  {/* Evidence Display (Checkmark if present, Cross if absent) */}
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                    <span className="text-slate-400 font-medium">Evidence:</span>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                        skill.evidence?.mySkills
                          ? "bg-purple-500/15 text-purple-300 border border-purple-500/30"
                          : "bg-slate-950/70 text-slate-500 border border-slate-800"
                      }`}
                    >
                      {skill.evidence?.mySkills ? "✓ My Skills" : "✗ My Skills"}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                        skill.evidence?.resume
                          ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                          : "bg-slate-950/70 text-slate-500 border border-slate-800"
                      }`}
                    >
                      {skill.evidence?.resume ? "✓ Resume" : "✗ Resume"}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                        skill.evidence?.github
                          ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                          : "bg-slate-950/70 text-slate-500 border border-slate-800"
                      }`}
                    >
                      {skill.evidence?.github ? "✓ GitHub" : "✗ GitHub"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-36 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60">
                    <div
                      className={`h-full ${
                        skill.status === "Strong"
                          ? "bg-emerald-500"
                          : skill.status === "Moderate"
                          ? "bg-amber-500"
                          : "bg-slate-600"
                      }`}
                      style={{ width: `${skill.studentScore}%` }}
                    />
                  </div>

                  <span className="text-sm font-bold text-slate-200 w-12 text-right">
                    {skill.studentScore}%
                  </span>

                  <span
                    className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                      skill.status === "Strong"
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        : skill.status === "Moderate"
                        ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        : "bg-red-500/15 text-red-300 border border-red-500/30"
                    }`}
                  >
                    {skill.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Missing Skills Section */}
        {missingList.length > 0 && (
          <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-5 mb-6">
            <h2 className="text-lg font-bold text-white">
              Skills You Need to Learn
            </h2>
            <p className="text-slate-400 text-xs mt-1">
              These skills are required for your target role but are not yet evidenced in your profile.
            </p>
            <div className="flex flex-wrap gap-2 mt-3.5">
              {missingList.map((skill) => (
                <span
                  key={skill}
                  className="px-3.5 py-1.5 rounded-xl bg-red-500/15 text-red-300 border border-red-500/30 text-xs font-semibold"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Next step to Roadmap */}
        <div className="bg-gradient-to-r from-slate-900/95 via-blue-950/40 to-slate-900/95 border border-blue-500/25 text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-5 backdrop-blur-xl">
          <div>
            <h2 className="text-xl font-bold">Ready for your roadmap?</h2>
            <p className="text-slate-400 text-sm mt-1">
              Use this skill gap analysis to follow a tailored career roadmap.
            </p>
          </div>
          <button
            onClick={() =>
              navigate(
                `/career-roadmap?role=${encodeURIComponent(
                  analysis.targetRole || roleName
                )}`
              )
            }
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-500 transition whitespace-nowrap"
          >
            Generate Roadmap →
          </button>
        </div>
      </div>
    </div>
  );
};

export default SkillGap;