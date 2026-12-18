import React, { useState } from "react";
import { Search } from "lucide-react";
import { apiFetch } from "../services/api";
import { PriorityBadge, StatusBadge } from "../components/StatusBadge";
import { SeverityBar } from "../components/SeverityBar";
import type { ComplaintStatus, PriorityLevel } from "../types";

interface PublicTrackResult {
  tracking_code: string;
  title: string;
  category: string;
  status: ComplaintStatus;
  priority: PriorityLevel;
  severity_score: number;
  ward_or_zone?: string;
  created_at?: string;
  timeline: Array<{ status: string; note?: string; created_at?: string }>;
}

export const TrackComplaintPage: React.FC = () => {
  const [code, setCode] = useState("CE-2026-1001");
  const [result, setResult] = useState<PublicTrackResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<PublicTrackResult>(`/complaints/track/${encodeURIComponent(code.trim())}`);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Tracking code not found.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Track a Civic Complaint</h1>
        <p className="text-sm text-slate-500 mt-1">
          Enter any CivicEye tracking ID (e.g., <span className="font-mono">CE-2026-1001</span>) to view public
          resolution progress.
        </p>
      </div>

      <form onSubmit={lookup} className="glass-card p-4 flex gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="CE-2026-1001"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-sm font-mono"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white text-sm font-semibold"
        >
          {loading ? "Searching..." : "Track"}
        </button>
      </form>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {result && (
        <div className="glass-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-mono font-semibold text-electric-500">{result.tracking_code}</span>
              <h2 className="text-lg font-bold mt-0.5">{result.title}</h2>
            </div>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={result.priority} />
              <StatusBadge status={result.status} />
            </div>
          </div>

          <SeverityBar score={result.severity_score} />

          <div className="text-xs text-slate-500 flex flex-wrap gap-4">
            <span>Category: {result.category}</span>
            {result.ward_or_zone && <span>Zone: {result.ward_or_zone}</span>}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Public Timeline</h3>
            <ol className="space-y-3 border-l-2 border-slate-200 dark:border-slate-800 pl-4">
              {result.timeline.map((step, i) => (
                <li key={i} className="text-xs">
                  <div className="font-semibold capitalize">{step.status.replace("_", " ")}</div>
                  {step.note && <p className="text-slate-500">{step.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};
