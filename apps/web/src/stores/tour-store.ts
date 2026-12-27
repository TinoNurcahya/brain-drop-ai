import { create } from "zustand";
import { DEMO_TOUR_STEPS } from "@/lib/demo-tour-steps";

const TOUR_SEEN_SESSION_KEY = "braindrop_demo_tour_seen";

function readSeenFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(TOUR_SEEN_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function writeSeenFlag(seen: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (seen) {
      sessionStorage.setItem(TOUR_SEEN_SESSION_KEY, "1");
    } else {
      sessionStorage.removeItem(TOUR_SEEN_SESSION_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

interface TourState {
  isOpen: boolean;
  stepIndex: number;
  hasSeenThisSession: boolean;

  startTour: (fromStep?: number) => void;
  startTourIfUnseen: () => void;
  goToStep: (index: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  closeTour: (markSeen?: boolean) => void;
  resetTourSession: () => void;
}

export const useTourStore = create<TourState>((set, get) => ({
  isOpen: false,
  stepIndex: 0,
  hasSeenThisSession: false,

  startTour: (fromStep = 0) => {
    const clamped = Math.max(
      0,
      Math.min(DEMO_TOUR_STEPS.length - 1, fromStep)
    );
    set({
      isOpen: true,
      stepIndex: clamped,
    });
  },

  startTourIfUnseen: () => {
    if (readSeenFlag() || get().hasSeenThisSession) return;
    set({
      isOpen: true,
      stepIndex: 0,
    });
  },

  goToStep: (index) => {
    const clamped = Math.max(0, Math.min(DEMO_TOUR_STEPS.length - 1, index));
    set({ stepIndex: clamped });
  },

  nextStep: () => {
    const { stepIndex } = get();
    if (stepIndex >= DEMO_TOUR_STEPS.length - 1) {
      writeSeenFlag(true);
      set({
        isOpen: false,
        stepIndex: 0,
        hasSeenThisSession: true,
      });
      return;
    }
    set({ stepIndex: stepIndex + 1 });
  },

  prevStep: () => {
    const { stepIndex } = get();
    set({ stepIndex: Math.max(0, stepIndex - 1) });
  },

  closeTour: (markSeen = true) => {
    if (markSeen) {
      writeSeenFlag(true);
    }
    set((state) => ({
      isOpen: false,
      hasSeenThisSession: markSeen ? true : state.hasSeenThisSession,
    }));
  },

  resetTourSession: () => {
    writeSeenFlag(false);
    set({
      hasSeenThisSession: false,
    });
  },
}));
