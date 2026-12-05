import React from "react";

/**
 * Subtle, low-contrast career & engineering themed animated background.
 * Renders behind all page content with pointer-events disabled and respects
 * prefers-reduced-motion via CSS rules in globals.css.
 */
export default function CareerTechBackground() {
  return (
    <div className="career-tech-bg" aria-hidden="true">
      {/* Blueprint Engineering Grid */}
      <div className="career-tech-grid" />

      {/* Soft Moving Atmospheric Gradients (Purple / Blue / Cyan) */}
      <div className="career-glow career-glow-purple" />
      <div className="career-glow career-glow-blue" />
      <div className="career-glow career-glow-cyan" />

      {/* Minimal Circuit / Career-Growth Pathway SVG */}
      <svg
        className="career-tech-svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="pathGradBlue" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="pathGradPurple" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#a855f7" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        {/* Faint static structural circuit & growth trajectories */}
        <path
          d="M-40 760 H 220 L 310 670 H 540 L 630 580 H 900 L 1010 470 H 1240 L 1360 350 H 1500"
          stroke="rgba(99, 102, 241, 0.14)"
          strokeWidth="1.2"
        />
        <path
          d="M80 920 V 740 L 180 640 V 480 L 290 370 H 520 L 620 270 H 880 L 980 170 H 1300"
          stroke="rgba(59, 130, 246, 0.12)"
          strokeWidth="1"
        />
        <path
          d="M420 920 L 520 820 H 780 L 890 710 H 1120 L 1230 600 H 1480"
          stroke="rgba(34, 211, 238, 0.10)"
          strokeWidth="1"
        />

        {/* Animated subtle signal pulses along growth paths */}
        <path
          className="circuit-pulse circuit-pulse-1"
          d="M-40 760 H 220 L 310 670 H 540 L 630 580 H 900 L 1010 470 H 1240 L 1360 350 H 1500"
          stroke="url(#pathGradBlue)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          className="circuit-pulse circuit-pulse-2"
          d="M80 920 V 740 L 180 640 V 480 L 290 370 H 520 L 620 270 H 880 L 980 170 H 1300"
          stroke="url(#pathGradPurple)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Connected milestone / network nodes */}
        <g className="career-nodes">
          <circle cx="310" cy="670" r="3" fill="#8b5cf6" opacity="0.38" />
          <circle cx="630" cy="580" r="3.5" fill="#3b82f6" opacity="0.42" className="node-pulse" />
          <circle cx="1010" cy="470" r="3" fill="#22d3ee" opacity="0.38" />
          <circle cx="1360" cy="350" r="4" fill="#22d3ee" opacity="0.45" className="node-pulse-delay" />

          <circle cx="290" cy="370" r="3" fill="#6366f1" opacity="0.35" />
          <circle cx="620" cy="270" r="3.5" fill="#a855f7" opacity="0.4" className="node-pulse-delay" />
          <circle cx="980" cy="170" r="3" fill="#3b82f6" opacity="0.38" />

          <circle cx="780" cy="820" r="2.5" fill="#22d3ee" opacity="0.32" />
          <circle cx="1120" cy="710" r="3" fill="#3b82f6" opacity="0.35" className="node-pulse" />
        </g>

        {/* Subtle technical / programming markers */}
        <g
          fill="rgba(148, 163, 184, 0.08)"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          fontSize="13"
          fontWeight="600"
        >
          <text x="160" y="210" className="tech-glyph-float">{"</>"}</text>
          <text x="1180" y="240" className="tech-glyph-float-delay">{"{ skill: true }"}</text>
          <text x="860" y="790" className="tech-glyph-float">{"=> career.grow()"}</text>
          <text x="240" y="540" className="tech-glyph-float-delay">{"01 // path"}</text>
        </g>
      </svg>
    </div>
  );
}
