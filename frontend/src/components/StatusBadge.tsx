import React from "react";
import type { ComplaintStatus, PriorityLevel } from "../types";

const STATUS_STYLES: Record<ComplaintStatus, string> = {
  submitted: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  under_review: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  assigned: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  in_progress: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  resolved: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  rejected: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  reopened: "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300",
};

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  medium: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
  high: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  critical: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 font-semibold",
};

export const StatusBadge: React.FC<{ status: ComplaintStatus }> = ({ status }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_STYLES[status] || STATUS_STYLES.submitted}`}>
    {status.replace("_", " ")}
  </span>
);

export const PriorityBadge: React.FC<{ priority: PriorityLevel }> = ({ priority }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium}`}>
    {priority}
  </span>
);
