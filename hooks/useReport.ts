"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { answered, LOAD_NO_ANSWER } from "@/lib/noAnswer";
import type { ApiResponse } from "@/types/api";

/**
 * Loads something for the admin screen and again whenever `key` changes (a new period or filter). An answer to an
 * older request never replaces a newer one, and nothing of the last period shows while the next one loads.
 */
export function useReport<T>(key: string, load: () => Promise<ApiResponse<T>>) {
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key: "" });
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });

  useEffect(() => {
    let active = true;
    void answered(latest.current(), LOAD_NO_ANSWER).then((res) => {
      if (!active) return;
      setState(
        res.success && res.data !== undefined
          ? { key, data: res.data }
          : { key, error: res.message || "Could not load this. Please try again." },
      );
    });
    return () => {
      active = false;
    };
  }, [key, attempt]);

  const retry = useCallback(() => {
    setState({ key: "" });
    setAttempt((n) => n + 1);
  }, []);

  const current = state.key === key;
  return {
    data: current ? state.data : undefined,
    error: current ? (state.error ?? null) : null,
    loading: !current,
    retry,
  };
}
