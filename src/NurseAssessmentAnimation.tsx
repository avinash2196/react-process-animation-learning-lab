/**
 * NurseAssessmentAnimation.tsx
 *
 * Purpose:
 *   Animates the first stage of a clinical encounter: a nurse documenting patient
 *   data (vitals, pain score, subjective notes) into an EHR system. The animation
 *   then shows the completed assessment being transferred as a file to the next
 *   stage in the workflow.
 *
 * How it fits into the system:
 *   This component sits in the TOP pane of CombinedAnimation. It drives an internal
 *   "progress" value from 0 -> 1 using requestAnimationFrame (rAF). When progress
 *   reaches 1 it fires the `onComplete` callback, signalling CombinedAnimation to
 *   start the bridge/file-transfer animation and then the Doctor pane.
 *
 * Timeline (progress 0.0 -> 1.0):
 *   0.00 - 0.35  Nurse writes on notepad (scribble animation)
 *   0.35 - 0.55  Arrow draws toward the system (currently transparent, structure kept)
 *   0.35 - 0.80  File icon arcs from notepad toward EHR monitor
 *   0.60         Vitals card appears in monitor
 *   0.75         Pain card appears in monitor
 *   0.90         Subjective Notes card appears in monitor
 *   1.00         onComplete fires -> bridge animation starts
 *
 * Design notes:
 *   - rAF-based progress (not CSS transitions) was chosen so that the speed of every
 *     sub-animation can be driven from a single, inspectable number. This pattern is
 *     common in game engines and canvas renderers; it makes speed tweaks trivial.
 *   - Icons accept optional URL overrides so the component can be themed without code
 *     changes - all defaults are inline SVG, keeping the demo self-contained.
 *
 * Learning notes:
 *   - `mapRange` converts a global progress slice into a local 0-1 sub-progress,
 *     the same concept used in video-editing timeline tracks.
 *   - `useMemo` wraps icon components to prevent unnecessary re-renders every frame
 *     (the rAF loop calls setStep ~60 times per second).
 */

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { clamp01, mapRange, easeInOutQuad } from "./utils/animation";

// ---------------------------------------------------------------------------
// Fallback SVG icons - used when no external icon URL is provided
// ---------------------------------------------------------------------------

const SvgNurseCap = () => (
  <svg viewBox="0 0 160 160" className="w-36 h-36">
    <defs>
      <linearGradient id="scrub" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stopColor="#cfe3ff" />
        <stop offset="100%" stopColor="#b5d0fb" />
      </linearGradient>
    </defs>
    <circle cx="80" cy="65" r="28" fill="#ffd9b3" stroke="#3b3b46" strokeWidth="3" />
    <circle cx="60" cy="47" r="14" fill="#2a2a33" />
    <path d="M35 35 L125 35 L110 15 L50 15 Z" fill="#fff" stroke="#3b3b46" strokeWidth="3" />
    <path d="M78 18 v18 M68 27 h20" stroke="#e11d48" strokeWidth="5" strokeLinecap="round" />
    <rect x="40" y="92" width="80" height="58" rx="16" fill="url(#scrub)" stroke="#3b3b46" strokeWidth="3" />
    <path d="M55 95 q25 40 50 0" stroke="#333" strokeWidth="4" fill="none" />
    <circle cx="105" cy="120" r="6" fill="#666" />
  </svg>
);

const DefaultMonitor = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-3xl bg-slate-200 p-3 border border-slate-300 shadow-inner">
    <div className="rounded-2xl bg-white p-4 border border-slate-200 space-y-3">
      {children}
    </div>
    <div className="h-3 bg-slate-300 rounded-b-2xl mt-2" />
  </div>
);

const DefaultVitalsIcon = () => (
  <svg viewBox="0 0 48 48" className="w-6 h-6">
    <path d="M8 24c0-8.836 7.164-16 16-16s16 7.164 16 16-7.164 16-16 16S8 32.836 8 24z" fill="#e6f7ee" />
    <path d="M10 24h8l3-6 6 18 4-12h7" fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const DefaultPainIcon = () => (
  <svg viewBox="0 0 48 48" className="w-6 h-6">
    <circle cx="24" cy="24" r="20" fill="#eef2ff" />
    <circle cx="18" cy="20" r="2.8" fill="#334155" />
    <circle cx="30" cy="20" r="2.8" fill="#334155" />
    <path d="M16 32 q8 -6 16 0" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />
  </svg>
);

const DefaultNotesIcon = () => (
  <svg viewBox="0 0 48 48" className="w-6 h-6">
    <rect x="10" y="8" width="28" height="32" rx="4" fill="#fff7ed" stroke="#9a3412" strokeWidth="2" />
    <path d="M16 16h16M16 22h16M16 28h12" stroke="#9a3412" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

/**
 * MonitorCard - A single animated data row inside the EHR monitor.
 * Fades in with a spring animation when `visible` becomes true.
 */
const MonitorCard: React.FC<{
  title: string;
  visible: boolean;
  Icon: React.FC;
  scale?: number;
}> = ({ title, visible, Icon, scale = 1 }) => (
  <motion.div
    initial={{ opacity: 0, y: 8, scale: 0.98 }}
    animate={visible ? { opacity: 1, y: 0, scale: 1 * scale } : { opacity: 0, y: 8, scale: 0.98 * scale }}
    transition={{ type: "spring", stiffness: 260, damping: 22 }}
    className={`flex items-center gap-2 rounded-lg border p-2 text-sm ${
      visible ? "bg-emerald-50 border-emerald-200" : "bg-transparent border-transparent"
    }`}
    style={{ transform: `scale(${scale})` }}
  >
    <Icon />
    <div className="text-slate-800 font-medium">{title}</div>
  </motion.div>
);

/**
 * NurseScribble - Simulates a nurse filling in a form by progressively
 * revealing horizontal lines, like handwriting growing across a notepad.
 */
const NurseScribble: React.FC<{ progress: number }> = ({ progress }) => {
  const lines = Array.from({ length: 10 }, (_, i) => {
    const pct = Math.min(1, Math.max(0, progress * 1.2 - i * 0.08));
    return (
      <div key={i} className="h-2 my-1 bg-slate-300 rounded" style={{ width: `${pct * 100}%` }} />
    );
  });
  return <div className="w-full">{lines}</div>;
};

/**
 * ArrowToSystem - Draws a dashed line from the notepad toward the EHR monitor.
 * Currently rendered with transparent stroke (structure kept for future use).
 */
const ArrowToSystem: React.FC<{ progress: number }> = ({ progress }) => {
  if (progress <= 0) return null;

  const length = 320;
  const dash = Math.max(0.0001, length * progress);

  return (
    <motion.svg
      viewBox="0 0 340 80"
      className="w-full h-16"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
    >
      <defs>
        <marker id="arrowHead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
          <path d="M0,0 L10,3 L0,6 Z" fill="transparent" />
        </marker>
      </defs>
      <line
        x1="10"
        y1="40"
        x2="320"
        y2="40"
        stroke="transparent"
        strokeWidth="6"
        strokeDasharray={`${dash} ${length}`}
        markerEnd={progress > 0.05 ? "url(#arrowHead)" : undefined}
      />
    </motion.svg>
  );
};

/**
 * FileTransfer - Animates a file icon moving along a semicircular arc inside
 * the nurse panel (from left/notepad side to right/monitor side).
 *
 * Uses SVG `getPointAtLength` to follow an SVG arc path, which keeps the
 * motion path as declarative SVG rather than hard-coded math.
 */
const FileTransfer: React.FC<{ progress: number; fileIconUrl?: string }> = ({
  progress,
  fileIconUrl,
}) => {
  if (!fileIconUrl || progress <= 0 || progress > 1) return null;

  const p = easeInOutQuad(clamp01(progress));

  const pathData = "M 10 40 A 155 155 0 0 1 320 40";
  const svgPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svgPath.setAttribute("d", pathData);

  const totalLength = svgPath.getTotalLength();
  const point = svgPath.getPointAtLength(totalLength * p);

  const viewW = 340;
  const viewH = 80;
  const leftPct = (point.x / viewW) * 100;
  const topPct = (point.y / viewH) * 100;

  return (
    <motion.div
      className="absolute"
      style={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        transform: "translate(-50%, -140%)",
      }}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 3.9 }}
      transition={{ duration: 0.2 }}
    >
      <img src={fileIconUrl} alt="File icon" className="w-8 h-8 object-contain" />
    </motion.div>
  );
};

// ---------------------------------------------------------------------------
// Public component API
// ---------------------------------------------------------------------------

export interface NurseAssessmentAnimationProps {
  nurseIconUrl?: string;
  computerIconUrl?: string;
  fileIconUrl?: string;
  vitalsIconUrl?: string;
  painIconUrl?: string;
  subjectiveIconUrl?: string;
  /** Called once when the full animation sequence reaches completion. */
  onComplete?: () => void;
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

/**
 * NurseAssessmentAnimation
 *
 * Orchestrates the nurse-side clinical workflow animation:
 *   1. Nurse writes assessment data on a notepad.
 *   2. File packet travels to the EHR monitor.
 *   3. Assessment entries appear in the monitor one by one.
 *   4. `onComplete` is invoked so the parent can chain the next stage.
 */
export default function NurseAssessmentAnimation({
  nurseIconUrl,
  computerIconUrl,
  fileIconUrl,
  vitalsIconUrl,
  painIconUrl,
  subjectiveIconUrl,
  onComplete,
}: NurseAssessmentAnimationProps) {
  const [step, setStep] = useState(0);
  const [firedComplete, setFiredComplete] = useState(false);

  // Total animation wall-clock duration in milliseconds.
  const ANIMATION_DURATION_MS = 6000;

  // Drive progress 0 -> 1 using rAF delta-time so playback is frame-rate-independent.
  React.useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setStep((s) => {
        if (s >= 1) return 1;
        return Math.min(1, s + dt / ANIMATION_DURATION_MS);
      });
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Fire onComplete exactly once when the timeline reaches the end.
  React.useEffect(() => {
    if (!firedComplete && step >= 1) {
      setFiredComplete(true);
      onComplete?.();
    }
  }, [step, firedComplete, onComplete]);

  // Memoised icon components - prevents re-creating on every rAF tick.
  const NurseIcon = useMemo(
    () =>
      nurseIconUrl
        ? () => <img src={nurseIconUrl} alt="Nurse" className="w-36 h-36 object-contain" />
        : SvgNurseCap,
    [nurseIconUrl],
  );

  const VitalsIcon = useMemo(
    () =>
      vitalsIconUrl
        ? () => <img src={vitalsIconUrl} alt="Vitals" className="w-6 h-6" />
        : DefaultVitalsIcon,
    [vitalsIconUrl],
  );

  const PainIcon = useMemo(
    () =>
      painIconUrl
        ? () => <img src={painIconUrl} alt="Pain" className="w-6 h-6" />
        : DefaultPainIcon,
    [painIconUrl],
  );

  const NotesIcon = useMemo(
    () =>
      subjectiveIconUrl
        ? () => <img src={subjectiveIconUrl} alt="Notes" className="w-6 h-6" />
        : DefaultNotesIcon,
    [subjectiveIconUrl],
  );

  // Timeline slices - each maps a global progress window to [0, 1].
  const writeProg = mapRange(step, 0.0, 0.35);
  const arrowProg = mapRange(step, 0.35, 0.55);
  const fileProg  = mapRange(step, 0.35, 0.80);

  const showVitals = step >= 0.6;
  const showPain   = step >= 0.75;
  const showNotes  = step >= 0.9;

  return (
    <div className="w-full min-h-[520px] bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6">
      <div className="grid grid-cols-12 gap-6 items-center">

        {/* Left: Nurse + notepad */}
        <div className="col-span-4 flex gap-4">
          <NurseIcon />
          <div className="w-full max-w-[260px] p-3 bg-amber-50 border border-amber-200 rounded-2xl shadow-inner">
            <div className="h-4 w-24 bg-amber-200/70 rounded mb-2" />
            <NurseScribble progress={writeProg} />
          </div>
        </div>

        {/* Centre: Arrow + file transfer icon */}
        <div className="col-span-4 relative z-0">
          {(arrowProg > 0 || fileProg > 0) && (
            <>
              <ArrowToSystem progress={arrowProg} />
              <FileTransfer progress={fileProg} fileIconUrl={fileIconUrl} />
            </>
          )}
        </div>

        {/* Right: EHR monitor displaying assessment results */}
        <div className="col-span-4">
          {computerIconUrl ? (
            <div
              className="relative flex justify-center items-center z-10 -translate-x-18"
              style={{ maxWidth: "400px", width: "400px" }}
            >
              <img src={computerIconUrl} alt="EHR Monitor" className="w-full h-auto object-contain" />
              <div
                className="absolute flex flex-col items-center justify-center space-y-1"
                style={{ top: "8%", left: "13%", width: "74%", height: "56%" }}
              >
                <MonitorCard title="Vitals" visible={showVitals} Icon={VitalsIcon} scale={1.0} />
                <MonitorCard title="Pain Assessment" visible={showPain} Icon={PainIcon} scale={1.0} />
                <MonitorCard title="Subjective Notes" visible={showNotes} Icon={NotesIcon} scale={1.0} />
              </div>
            </div>
          ) : (
            <DefaultMonitor>
              <MonitorCard title="Vitals" visible={showVitals} Icon={VitalsIcon} />
              <MonitorCard title="Pain Assessment" visible={showPain} Icon={PainIcon} />
              <MonitorCard title="Subjective Notes" visible={showNotes} Icon={NotesIcon} />
            </DefaultMonitor>
          )}
        </div>

      </div>
    </div>
  );
}
