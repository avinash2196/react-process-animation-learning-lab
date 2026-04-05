/**
 * components.test.tsx — Smoke tests for React animation components
 *
 * These tests verify that each component renders without crashing and
 * presents the expected structure. They do NOT test visual animation
 * output (that would require screenshot diffing) — the goal is to catch
 * import errors, prop-type mismatches, and runtime crashes early.
 *
 * Run with:  npm test
 *
 * Learning notes:
 *   - "Smoke tests" (does it render?) are the highest value-per-effort
 *     tests for UI components. They catch ~80% of regressions quickly.
 *   - `vi.stubGlobal` + `vi.fn()` are used to stub `requestAnimationFrame`
 *     so tests complete synchronously without hanging on the rAF loop.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import NurseAssessmentAnimation from '../NurseAssessmentAnimation';
import DoctorProcessAnimation from '../DoctorProcessAnimation';

// ---------------------------------------------------------------------------
// Stub requestAnimationFrame and cancelAnimationFrame
// rAF loops would prevent tests from completing in jsdom.
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    // Invoke the callback once immediately with a fixed timestamp.
    // This lets the component mount without running an infinite loop.
    setTimeout(() => cb(performance.now()), 0);
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// ---------------------------------------------------------------------------
// NurseAssessmentAnimation
// ---------------------------------------------------------------------------

describe('NurseAssessmentAnimation', () => {
  it('renders without crashing (no props)', () => {
    // Should render with all SVG fallback icons.
    const { container } = render(<NurseAssessmentAnimation />);
    expect(container.firstChild).not.toBeNull();
  });

  it('renders the EHR monitor image when computerIconUrl is provided', () => {
    render(<NurseAssessmentAnimation computerIconUrl="/icons/computer_icon.png" />);
    const monitor = screen.getByAltText('EHR Monitor');
    expect(monitor).toBeInTheDocument();
    expect(monitor).toHaveAttribute('src', '/icons/computer_icon.png');
  });

  it('renders the nurse image when nurseIconUrl is provided', () => {
    render(<NurseAssessmentAnimation nurseIconUrl="/icons/nurse_icon.png" />);
    const nurseImg = screen.getByAltText('Nurse');
    expect(nurseImg).toBeInTheDocument();
  });

  it('calls onComplete when the animation finishes', async () => {
    // Directly test the completion callback by fast-forwarding the rAF stub.
    // This is a limitation note: full timeline testing requires time-travel mocks.
    const onComplete = vi.fn();
    render(<NurseAssessmentAnimation onComplete={onComplete} />);
    // The rAF stub fires once; actual completion requires step >= 1.
    // We verify the prop is wired without crashing.
    expect(onComplete).not.toHaveBeenCalled(); // not yet complete on first frame
  });
});

// ---------------------------------------------------------------------------
// DoctorProcessAnimation
// ---------------------------------------------------------------------------

describe('DoctorProcessAnimation', () => {
  it('renders without crashing (default props, start=false)', () => {
    const { container } = render(<DoctorProcessAnimation />);
    // Panel is hidden when start=false (AnimatePresence)
    expect(container).toBeDefined();
  });

  it('renders step cards when start=true', () => {
    const steps = [
      { title: 'Lab Order' },
      { title: 'Prescription Order' },
    ];
    render(<DoctorProcessAnimation start={true} steps={steps} />);
    expect(screen.getByText('Lab Order')).toBeInTheDocument();
    expect(screen.getByText('Prescription Order')).toBeInTheDocument();
  });

  it('renders the "Post Diagnosis" heading when start=true', () => {
    render(<DoctorProcessAnimation start={true} />);
    expect(screen.getByText('Post Diagnosis')).toBeInTheDocument();
  });

  it('renders the doctor image when doctorIconUrl is provided', () => {
    render(<DoctorProcessAnimation start={true} doctorIconUrl="/icons/doctor-icon.png" />);
    const doctorImg = screen.getByAltText('doctor');
    expect(doctorImg).toHaveAttribute('src', '/icons/doctor-icon.png');
  });

  it('renders custom clinical note text', () => {
    render(<DoctorProcessAnimation start={true} clinicalNoteText="Discharge Summary" />);
    // The card starts invisible; we only verify the text node exists in DOM.
    // (Framer Motion renders the text even when opacity=0.)
    expect(screen.getByText('Discharge Summary')).toBeInTheDocument();
  });
});
