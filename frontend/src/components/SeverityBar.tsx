import React from "react";

interface SeverityBarProps {
  score: number;
  showLabel?: boolean;
}

export const SeverityBar: React.FC<SeverityBarProps> = ({ score, showLabel = true }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const color =
    clamped >= 82
      ? "bg-rose-600"
      : clamped >= 65
      ? "bg-amber-500"
      : clamped >= 45
      ? "bg-sky-500"
      : "bg-slate-400";

  return (
    <div className="space-y-1">
      {showLabel && (
        <div className="flex justify-between text-xs">
          <span className="text-slate-500">Severity Score</span>
          <span className="font-semibold">{clamped}/100</span>
        </div>
      )}
      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
};
