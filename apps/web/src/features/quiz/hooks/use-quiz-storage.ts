"use client";

import { useCallback, useEffect, useState } from "react";
import type { QuizAnswersMap } from "../lib/schema";

interface StoredState {
  stepIndex: number;
  answers: QuizAnswersMap;
  submitted: boolean;
}

const EMPTY: StoredState = { stepIndex: 0, answers: {}, submitted: false };

/**
 * Sync quiz progress to localStorage under a stable per-transformation
 * key so a page refresh preserves the step and answers. Uses a
 * hydration guard: initial state is EMPTY on both server + first
 * client render, then reads from storage after mount to avoid mismatch.
 */
export function useQuizStorage(storageKey: string | null) {
  const [state, setState] = useState<StoredState>(EMPTY);
  const [hydrated, setHydrated] = useState(false);

  // Read on mount only — never during SSR / first render.
  useEffect(() => {
    if (!storageKey) {
      setHydrated(true);
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredState;
        if (parsed && typeof parsed.stepIndex === "number") {
          setState(parsed);
        }
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, [storageKey]);

  // Write on every change once hydrated.
  useEffect(() => {
    if (!hydrated || !storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // storage full / disabled — silently continue
    }
  }, [hydrated, storageKey, state]);

  const setStepIndex = useCallback((i: number) => {
    setState((prev) => ({ ...prev, stepIndex: i }));
  }, []);

  const setAnswer = useCallback((questionIndex: number, answer: QuizAnswersMap[number]) => {
    setState((prev) => ({
      ...prev,
      answers: { ...prev.answers, [questionIndex]: answer },
    }));
  }, []);

  const submit = useCallback(() => {
    setState((prev) => ({ ...prev, submitted: true }));
  }, []);

  const reset = useCallback(() => {
    setState(EMPTY);
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // ignore
      }
    }
  }, [storageKey]);

  return { state, hydrated, setStepIndex, setAnswer, submit, reset };
}
