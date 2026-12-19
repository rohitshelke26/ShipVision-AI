import { useEffect, useState } from "react";
import { Activity, BarChart3, ChartNoAxesCombined, Clock3, Target } from "lucide-react";
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart } from "recharts";
import { EmptyState } from "../components/EmptyState";
import { StatCard } from "../components/StatCard";
import { fetchStats, getErrorMessage } from "../services/api";
import type { Stats } from "../types";

const COLORS = ["#3459d1", "#1a9d8c", "#7476c8", "#c88731", "#d9676a", "#9a6bc5", "#4b9b70", "#dc8051", "#4c8ebf", "#ba6591"];
const tooltipStyle = { background: "#ffffff", border: "1px solid #e3e8e2", borderRadius: 10, color: "#17211d", boxShadow: "0 12px 30px #17211d18" };

export function Analytics() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { fetchStats().then(setStats).catch((reason) => setError(getErrorMessage(reason))); }, []);
  const activity = stats?.activity.map((point) => ({ ...point, date: new Date(`${point.date}T12:00:00`).toLocaleDateString([], { month: "short", day: "numeric" }) })) ?? [];
  const categories = stats ? Object.entries(stats.category_distribution).map(([name, value]) => ({ name, value })) : [];
  const hasData = Boolean(stats?.total_images);

  return (
    <div className="page-stack">
      <div className="page-intro-row"><div><div className="eyebrow"><span className="eyebrow-line" /> SIGNAL / APPLICATION DATA</div><h1>Analytics</h1><p>Patterns from your real-world model runs. No synthetic benchmarks.</p></div><div className="data-source-tag"><Activity size={14} /> LIVE FROM LOCAL HISTORY</div></div>
      {error && <div className="alert alert-error">{error}</div>}
      <section className="stats-grid analytics-stats">
        <StatCard label="Images analyzed" value={stats?.total_images.toLocaleString() ?? "—"} helper="Saved analysis sessions" icon={BarChart3} accent="blue" />
        <StatCard label="Total detections" value={stats?.total_detections.toLocaleString() ?? "—"} helper="Objects found by model" icon={Target} accent="teal" />
        <StatCard label="Average confidence" value={stats ? `${(stats.average_confidence * 100).toFixed(1)}%` : "—"} helper="Across all detected objects" icon={ChartNoAxesCombined} accent="violet" />
        <StatCard label="Active days" value={stats?.activity.length.toString() ?? "—"} helper="Days with saved analyses" icon={Clock3} accent="amber" />
      </section>
      <div className="analytics-grid">
        <section className="panel analytics-wide">
          <div className="panel-heading"><div><div className="panel-kicker">ACTIVITY / DAILY TOTAL</div><h2>Detection activity</h2></div><span className="chart-caption">Detected objects per analyzed day</span></div>
          {hasData && activity.length ? <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={activity} margin={{ top: 16, right: 12, left: -12, bottom: 0 }}><CartesianGrid vertical={false} stroke="#e5e9e4" strokeDasharray="3 5" /><XAxis dataKey="date" tick={{ fill: "#738078", fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fill: "#738078", fontSize: 11 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={tooltipStyle} /><Line type="monotone" dataKey="count" name="Detections" stroke="#3459d1" strokeWidth={2.5} dot={{ fill: "#3459d1", stroke: "#fff", strokeWidth: 3, r: 4 }} activeDot={{ r: 6 }} /></LineChart></ResponsiveContainer></div> : <EmptyState title="No activity to chart" text={error ? "Analytics are unavailable until the backend connects." : "Your activity timeline will appear after you analyze an image."} />}
        </section>
        <section className="panel analytics-category">
          <div className="panel-heading"><div><div className="panel-kicker">CLASS BREAKDOWN</div><h2>Ship categories</h2></div></div>
          {hasData && categories.length ? <><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categories} dataKey="value" nameKey="name" innerRadius={67} outerRadius={94} paddingAngle={3} stroke="none">{categories.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}</Pie><Tooltip contentStyle={tooltipStyle} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{stats?.total_detections}</strong><span>OBJECTS</span></div></div><div className="category-legend">{categories.map((item, index) => <div key={item.name}><i style={{ background: COLORS[index % COLORS.length] }} /><span>{item.name}</span><b>{item.value}</b></div>)}</div></> : <EmptyState title="No class distribution yet" text="Class counts will be based on your model detections." />}
        </section>
        <section className="panel analytics-wide confidence-analytics">
          <div className="panel-heading"><div><div className="panel-kicker">MODEL SIGNAL / CONFIDENCE BANDS</div><h2>Confidence profile</h2></div><span className="panel-tag"><Target size={13} /> DETECTION SCORES</span></div>
          {hasData && stats?.confidence_distribution.some((item) => item.count > 0) ? <div className="analytics-chart short-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={stats.confidence_distribution} margin={{ top: 12, right: 8, left: -12, bottom: 0 }}><CartesianGrid vertical={false} stroke="#e5e9e4" strokeDasharray="3 5" /><XAxis dataKey="range" tick={{ fill: "#738078", fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fill: "#738078", fontSize: 11 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={tooltipStyle} /><Bar dataKey="count" name="Detections" fill="#1a9d8c" radius={[5, 5, 0, 0]} maxBarSize={60} /></BarChart></ResponsiveContainer></div> : <EmptyState title="No confidence data yet" text="Confidence bands show the distribution of actual detection scores." />}
        </section>
      </div>
      <div className="analytics-disclaimer"><Activity size={15} /><span>These charts summarize this installation’s saved detections. They do not represent verified model accuracy, precision, recall, or localization performance.</span></div>
    </div>
  );
}
