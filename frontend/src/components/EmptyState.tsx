import React from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, action }) => (
  <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
    <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center mx-auto text-slate-500">
      <Icon className="w-5 h-5" />
    </div>
    <h3 className="mt-3 text-sm font-semibold">{title}</h3>
    <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
