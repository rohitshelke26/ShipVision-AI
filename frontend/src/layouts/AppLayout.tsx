import { Suspense, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3, ChevronLeft, ChevronRight, CircleHelp,
  LayoutDashboard, Menu, Ship, Waves, X,
} from "lucide-react";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/detect", label: "Ship Detection", icon: ScanIcon, end: false },
  { to: "/analytics", label: "Analytics", icon: BarChart3, end: false },
  { to: "/model", label: "About Model", icon: CircleHelp, end: false },
];

function ScanIcon(props: { size?: number; strokeWidth?: number }) {
  return <Ship {...props} />;
}

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const current = links.find((link) => link.end ? location.pathname === link.to : location.pathname.startsWith(link.to));

  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="brand-row">
          <span className="brand-mark"><Waves size={22} strokeWidth={2.2} /></span>
          <span className="brand-name">shipvision<span>AI</span></span>
          <button className="icon-button collapse-button" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar">
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
          <button className="icon-button mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close sidebar"><X size={18} /></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`} onClick={() => setMobileOpen(false)}>
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {label === "Ship Detection" && <span className="nav-hotspot" />}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{current?.label ?? "Overview"}</strong></div>
          <span className="topbar-mark">MARITIME · COMPUTER VISION</span>
        </header>
        <div className="page-content"><Suspense fallback={<div className="route-loading"><span className="spin-loader" /> Loading workspace…</div>}><Outlet /></Suspense></div>
      </main>
    </div>
  );
}
