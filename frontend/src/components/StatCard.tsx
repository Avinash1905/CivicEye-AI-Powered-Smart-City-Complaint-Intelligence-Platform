import React from "react";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  iconClassName?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon: Icon,
  iconClassName = "bg-blue-500/10 text-electric-500",
}) => (
  <div className="glass-card p-5 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <div className={`p-2 rounded-xl ${iconClassName}`}>
        <Icon className="w-4 h-4" />
      </div>
    </div>
    <div className="mt-2 text-3xl font-bold tracking-tight">{value}</div>
    {sublabel && <div className="mt-1 text-[11px] text-slate-500">{sublabel}</div>}
  </div>
);
