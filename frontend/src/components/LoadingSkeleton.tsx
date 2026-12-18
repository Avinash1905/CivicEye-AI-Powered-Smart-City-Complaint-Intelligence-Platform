import React from "react";

export const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-3 animate-pulse" aria-busy="true" aria-label="Loading content">
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="h-20 rounded-xl bg-slate-200/70 dark:bg-navy-800/60 border border-slate-200/50 dark:border-slate-800"
      />
    ))}
  </div>
);
