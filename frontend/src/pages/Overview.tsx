import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Camera, Clock3, Crosshair, Image as ImageIcon, Layers3, Radar, Ship, Sparkles, Target, Timer, Waves } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "../components/EmptyState";
import { StatCard } from "../components/StatCard";
import { fetchStats, getErrorMessage, imageUrl } from "../services/api";
import type { Health, Stats } from "../types";

const COLORS = ["#3459d1", "#1a9d8c", "#7476c8", "#c88731", "#d9676a", "#9a6bc5", "#4b9b70", "#dc8051", "#4c8ebf", "#ba6591"];

export function Overview({ health }: { health: Health | null }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchStats().then(setStats).catch((reason) => setError(getErrorMessage(reason)));
  }, []);

  const greeting = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const categoryData = stats ? Object.entries(stats.category_distribution).map(([name, count]) => ({ name, count })) : [];
  return (
    <div className="page-stack">
      <section className="welcome-panel">
        <div className="welcome-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> MARITIME INTELLIGENCE · {greeting.toUpperCase()}</div>
          <h1>Maritime Intelligence<br /><span>Dashboard</span></h1>
          <p>AI-powered ship detection and classification using YOLOv8.</p>
          <Link className="button button-primary welcome-cta" to="/detect"><Crosshair size={17} /> Start a detection <ArrowRight size={16} /></Link>
        </div>
        <div className="radar-art" aria-hidden="true">
          <div className="radar-grid"><div className="radar-sweep" /><span className="radar-center" /><i className="radar-point point-one" /><i className="radar-point point-two" /><i className="radar-point point-three" /><span className="radar-ship"><Ship size={20} /></span></div>
          <div className="radar-label"><span className={`connection-dot ${health ? "online" : "offline"}`} /> {health?.model_loaded ? "MODEL ACTIVE" : "SYSTEM STATUS"} <b>{health?.model_loaded ? "READY" : health ? "MODEL OFFLINE" : "CONNECTING"}</b></div>
          <div className="radar-coordinates">10 SHIP CLASSES · YOLOv8</div>
        </div>
        <div className="welcome-orbit orbit-a" /><div className="welcome-orbit orbit-b" />
      </section>

      {error && <div className="alert alert-error"><strong>Couldn’t load live statistics.</strong> {error}</div>}
      <section className="stats-grid">
        <StatCard label="Images analyzed" value={stats ? stats.total_images.toLocaleString() : "—"} helper="Across all detection sessions" icon={ImageIcon} accent="blue" />
        <StatCard label="Ships detected" value={stats ? stats.total_detections.toLocaleString() : "—"} helper="Model-confirmed detections" icon={Ship} accent="teal" />
        <StatCard label="Average confidence" value={stats ? `${(stats.average_confidence * 100).toFixed(1)}%` : "—"} helper="Across detected objects" icon={Target} accent="violet" />
        <StatCard label="Leading category" value={stats?.most_detected_category ?? "—"} helper={stats?.most_detected_category ? "Most detected ship class" : "Appears after first detection"} icon={Layers3} accent="amber" />
      </section>

      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-heading"><div><div className="panel-kicker">DISTRIBUTION</div><h2>Ship categories</h2></div><Link to="/analytics" className="subtle-link">Full analytics <ArrowUpRight size={15} /></Link></div>
          {categoryData.length ? (
            <div className="category-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} margin={{ top: 8, right: 4, bottom: 42, left: -18 }}>
                  <CartesianGrid vertical={false} stroke="#e5e9e4" strokeDasharray="3 5" />
                  <XAxis dataKey="name" interval={0} angle={-33} textAnchor="end" tick={{ fill: "#738078", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: "#738078", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "#12281a0a" }} contentStyle={{ background: "#ffffff", border: "1px solid #e3e8e2", borderRadius: 10, color: "#17211d", boxShadow: "0 12px 30px #17211d18" }} />
                  <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={38}>{categoryData.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="Your category map starts here" text={error ? "Connect the backend to load your detection data." : "Run your first image through the model to see ship classes appear."} />}
        </section>
        <section className="panel activity-panel">
          <div className="panel-heading"><div><div className="panel-kicker">FIELD LOG</div><h2>Recent activity</h2></div><span className="panel-tag">LATEST ANALYSES</span></div>
          {stats?.recent_records.length ? (
            <div className="activity-list">
              {stats.recent_records.map((record) => (
                <div key={record.id} className="activity-item">
                  <div className="activity-thumb"><img src={imageUrl(record.original_image_url)} alt="" /><span><Camera size={12} /></span></div>
                  <div className="activity-copy"><strong>{record.filename}</strong><small>{new Date(record.created_at).toLocaleString()}</small></div>
                  <div className="activity-count"><b>{record.detection_count}</b><small>{record.detection_count === 1 ? "ship" : "ships"}</small></div>
                </div>
              ))}
            </div>
          ) : <EmptyState title="No detections yet" text="Your latest image analyses will show up here." />}
        </section>
      </div>

      <div className="bottom-grid">
        <section className="panel confidence-panel">
          <div className="panel-heading"><div><div className="panel-kicker">MODEL SIGNAL</div><h2>Confidence profile</h2></div><span className="panel-tag"><Sparkles size={13} /> LIVE DATA</span></div>
          {stats?.confidence_distribution.some((item) => item.count > 0) ? (
            <div className="confidence-bars">{stats.confidence_distribution.map((item, index) => {
              const max = Math.max(...stats.confidence_distribution.map((bucket) => bucket.count), 1);
              return <div className="confidence-row" key={item.range}><span>{item.range}</span><div className="confidence-track"><i style={{ width: `${Math.max((item.count / max) * 100, item.count ? 5 : 0)}%`, background: COLORS[index] }} /></div><b>{item.count}</b></div>;
            })}</div>
          ) : <p className="inline-empty">{error ? "Statistics are unavailable right now." : "Confidence insights appear after the first detection."}</p>}
        </section>
        <Link to="/detect" className="quick-detect-card">
          <div className="quick-deco"><Radar size={91} strokeWidth={0.8} /></div>
          <span className="quick-icon"><Waves size={18} /></span>
          <span className="panel-kicker">READY TO SCAN</span>
          <strong>Put the model<br />to work.</strong>
          <span className="quick-link">Open detection workspace <ArrowRight size={15} /></span>
        </Link>
      </div>
      <motion.div className="system-footnote" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><span><Timer size={14} /> Performance is measured per image.</span><span><Clock3 size={14} /> All times shown in your local timezone.</span></motion.div>
    </div>
  );
}
