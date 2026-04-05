> This repository is intended for learning, experimentation, and reference purposes. It is not designed as a production-grade system.

# React Process Animation — Learning Lab

A step-by-step visual walkthrough of a multi-stage workflow, built with React, TypeScript, and Framer Motion. Two animated panels show how healthcare data moves from a nurse assessment through a bridge transfer into a physician's order system.

---

## Overview

This project animates a two-stage clinical handoff workflow:

1. **Nurse Assessment** — A nurse documents vitals, pain scores, and subjective notes into an EHR system. The file is visually "transferred" across the screen.
2. **Bridge Transfer** — An animated file icon travels along a cubic Bézier curve from the nurse panel to the doctor panel, representing data moving between systems.
3. **Doctor Orders** — The physician receives the assessment and generates clinical orders (lab work, imaging, prescriptions, etc.), which appear as staggered cards in the UI.

The animation is driven by a single `requestAnimationFrame` loop that advances a progress value from `0` to `1`. Each sub-animation maps a slice of that global progress to its own `[0, 1]` range using a `mapRange` helper — the same timeline concept used in video editing software and game engines.

---

## Real-World Context

Multi-step process animations like this appear in:

| Domain | Example |
|---|---|
| Healthcare software | EHR workflow visualisations, onboarding tutorials |
| Logistics dashboards | Package tracking, order fulfilment steps |
| Finance platforms | Transaction lifecycle, approval chains |
| Developer tools | CI/CD pipeline visualisers, deployment step trackers |

The underlying technique — a single progress driver composited into sub-clips — is identical to how animation tools like Framer (production), Lottie files, and After Effects work at their core.

---

## What This Repo Demonstrates

- **Frame-rate-independent animation** using `requestAnimationFrame` and delta-time
- **Timeline composition** — driving many sub-animations from one `0 → 1` progress value
- **Cubic Bézier curves** for smooth, physics-feeling motion paths
- **Easing functions** (quadratic and cubic ease-in/out) and when to use each
- **Component sequencing** with `onComplete` callbacks and latched state
- **Responsive layout coordinates** computed from `getBoundingClientRect` (no hard-coded positions)
- **Framer Motion** spring animations, `AnimatePresence`, and staggered card reveals
- **Shared utility extraction** — pure functions tested in isolation
- **Vitest + React Testing Library** smoke tests for component trees

---

## Architecture / Component Flow

```
App
└── CombinedAnimation          (orchestrator — manages sequencing state)
    ├── NurseAssessmentAnimation  (TOP pane)
    │   ├── NurseScribble         animates notepad fill-in
    │   ├── ArrowToSystem         draws line to EHR (structural, hidden)
    │   ├── FileTransfer          file icon arcs along SVG path
    │   └── MonitorCard ×3        vitals / pain / notes fade in
    │
    ├── BridgePath               (MIDDLE — file flies between panels)
    │   └── motion.img            follows cubic Bézier curve
    │
    └── DoctorProcessAnimation   (BOTTOM pane)
        ├── OrderCard ×N          staggered order items
        └── motion.img            file handoff to EHR monitor
```

**Step-by-step flow:**

```
1. NurseAssessmentAnimation plays (rAF loop, 0 → 1 over 6 s)
      ↓ step 0.00–0.35: nurse scribble fills notepad
      ↓ step 0.35–0.80: file arc travels to monitor
      ↓ step 0.60–0.90: vitals / pain / notes appear in monitor
      ↓ step 1.00 → onComplete fires

2. CombinedAnimation receives onComplete callback
      → triggerFileRun() resets and starts BridgePath animation
      → bottomStartedOnce latches true (first time only)

3. BridgePath animates (separate rAF loop, ~1.6 s)
      → file icon follows cubic Bézier from top-right to bottom-left

4. DoctorProcessAnimation activates (start prop becomes true)
      → panel fades in
      → order cards stagger in (one per 375 ms)
      → file icon animates from doctor figure to EHR monitor
      → "Clinical Note" card appears in monitor
```

---

## Tech Stack

| Tool | Version | Role |
|---|---|---|
| React | 19 | UI component model |
| TypeScript | 5.8 | Static typing |
| Vite | 7 | Dev server and bundler |
| Framer Motion | 12 | Spring animations, AnimatePresence |
| Tailwind CSS | 4 | Utility-first styling |
| Vitest | 3 | Unit and component testing |
| React Testing Library | 16 | Component rendering tests |

---

## Project Structure

```
react-process-animation-learning-lab/
├── public/
│   └── icons/                    # PNG icons (nurse, doctor, monitor, file)
├── src/
│   ├── App.tsx                   # Entry point — renders CombinedAnimation
│   ├── CombinedAnimation.tsx     # Orchestrator: sequences the two panels
│   ├── NurseAssessmentAnimation.tsx  # TOP panel: nurse → EHR assessment
│   ├── DoctorProcessAnimation.tsx    # BOTTOM panel: doctor orders
│   ├── utils/
│   │   └── animation.ts          # Pure math utilities (clamp, easing, Bézier)
│   ├── test/
│   │   ├── setup.ts              # Vitest global setup (jest-dom matchers)
│   │   ├── animation.test.ts     # Unit tests for animation utilities
│   │   └── components.test.tsx   # Smoke tests for React components
│   ├── index.css                 # Tailwind entry
│   └── main.tsx                  # React DOM root
├── index.html
├── package.json
├── vite.config.ts                # Vite + Vitest config
├── tsconfig.json
└── LICENSE
```

---

## How to Run Locally

**Prerequisites:** [Node.js 18+](https://nodejs.org) and npm.

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/react-process-animation-learning-lab.git
cd react-process-animation-learning-lab

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for production

```bash
npm run build
npm run preview   # serve the built output locally
```

---

## How to Run Tests

```bash
# Run all tests once (CI mode)
npm test

# Watch mode (re-runs on file change)
npm run test:watch

# With coverage report
npm run test:coverage
```

Test files live in `src/test/`:
- `animation.test.ts` — pure unit tests for `clamp01`, `mapRange`, easing, and Bézier math
- `components.test.tsx` — smoke tests for `NurseAssessmentAnimation` and `DoctorProcessAnimation`

---

## Example Usage

Embed the combined animation in any React page by passing icon URLs and step definitions:

```tsx
import CombinedAnimation from './CombinedAnimation';

export default function Demo() {
  return (
    <CombinedAnimation
      nurseIconUrl="/icons/nurse_icon.png"
      computerIconUrl="/icons/computer_icon.png"
      fileIconUrl="/icons/file-icon.png"
      doctorIconUrl="/icons/doctor-icon.png"
      bottomSteps={[
        { title: 'Lab Order' },
        { title: 'Prescription Order' },
        { title: 'Imaging Order' },
        { title: 'Follow-up' },
        { title: 'Referral' },
      ]}
      topDurationMs={6000}
      bridgeDurationMs={1600}
    />
  );
}
```

All icon props are optional — the component ships with inline SVG fallbacks, so it works with zero configuration.

---

## Learning Outcomes

After studying this repository you should be able to:

1. Build a multi-stage UI workflow animation from scratch in React
2. Use a single progress value (0–1) to orchestrate multiple coordinated sub-animations
3. Apply quadratic and cubic easing functions and understand the visual difference
4. Implement a frame-rate-independent animation loop with `requestAnimationFrame`
5. Compute layout-relative coordinates with `getBoundingClientRect` for DOM-position–driven animations
6. Extract pure animation math into a separate module and unit-test it with Vitest
7. Write `@testing-library/react` smoke tests for animated components
8. Use Framer Motion `AnimatePresence`, spring physics, and staggered delays

---

## Limitations

This is a learning/reference project with the following intentional simplifications:

- **No state management library** — parent-level `useState` is sufficient for this demo but would not scale to a large app
- **No accessibility (a11y)** — the animation is purely visual; a production implementation would need `prefers-reduced-motion` support and ARIA live regions
- **Hard-coded animation duration** — `ANIMATION_DURATION_MS = 6000` is a constant; a real product would expose this as a prop
- **SVG path coordinates are fixed-size** — the inner-panel `FileTransfer` uses a fixed SVG viewBox; at extreme zoom levels the arc may not align perfectly
- **No error boundaries** — missing icon URLs will silently use SVG fallbacks, which is fine for a demo but should be explicit in production
- **No internationalisation (i18n)** — label strings are hard-coded in English

---

## Future Improvements

- Add play/pause/speed controls to `NurseAssessmentAnimation`
- Make the bridge Bézier control points configurable as props
- Add a `prefers-reduced-motion` version that skips all animation
- Add Storybook stories for each sub-component
- Extend tests with visual regression snapshots

---

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
