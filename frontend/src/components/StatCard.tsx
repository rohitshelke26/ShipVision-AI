import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";

interface Props {
  label: string;
  value: string;
  helper: string;
  icon: LucideIcon;
  accent: "blue" | "teal" | "violet" | "amber";
}

export function StatCard({ label, value, helper, icon: Icon, accent }: Props) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${accent}`}><Icon size={19} strokeWidth={1.8} /></div>
      <span className="stat-label">{label}</span>
      <div className="stat-value">{value}</div>
      <div className="stat-helper">{helper}<ArrowUpRight size={14} /></div>
    </article>
  );
}
