import { lazy, useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./layouts/AppLayout";
import { fetchHealth } from "./services/api";
import { usePreferences } from "./hooks/usePreferences";
import type { Health } from "./types";

const Overview = lazy(() => import("./pages/Overview").then((module) => ({ default: module.Overview })));
const Detection = lazy(() => import("./pages/Detection").then((module) => ({ default: module.Detection })));
const Analytics = lazy(() => import("./pages/Analytics").then((module) => ({ default: module.Analytics })));
const AboutModel = lazy(() => import("./pages/AboutModel").then((module) => ({ default: module.AboutModel })));

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const { preferences, setPreferences } = usePreferences();

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const status = await fetchHealth();
        if (active) setHealth(status);
      } catch {
        if (active) setHealth(null);
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 15_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Overview health={health} />} />
        <Route path="/detect" element={<Detection defaultConfidence={preferences.confidence} onConfidenceChange={(confidence) => setPreferences((current) => ({ ...current, confidence }))} />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/model" element={<AboutModel health={health} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
