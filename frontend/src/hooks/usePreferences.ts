import { useEffect, useState } from "react";

export interface Preferences {
  confidence: number;
}

const KEY = "shipvision-preferences";
const DEFAULT_CONFIDENCE = 0.25;

export function usePreferences() {
  const [preferences, setPreferences] = useState<Preferences>(() => {
    try {
      const saved = localStorage.getItem(KEY);
      const confidence = saved ? JSON.parse(saved).confidence : DEFAULT_CONFIDENCE;
      return {
        confidence:
          typeof confidence === "number" && confidence >= 0.1 && confidence <= 0.9
            ? confidence
            : DEFAULT_CONFIDENCE,
      };
    } catch {
      return { confidence: DEFAULT_CONFIDENCE };
    }
  });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(preferences));
    document.documentElement.removeAttribute("data-theme");
  }, [preferences]);

  return { preferences, setPreferences };
}
