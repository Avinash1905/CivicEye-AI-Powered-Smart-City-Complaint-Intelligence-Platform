import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Download, GitMerge, Search, ShieldAlert, Sparkles, UserPlus } from "lucide-react";
import { apiFetch, getAccessToken } from "../services/api";
import { PriorityBadge, StatusBadge } from "../components/StatusBadge";
import type { Complaint, WorkerSummary } from "../types";

interface AnalyticsSummary {
  total_complaints: number;
  new_complaints: number;
  active_complaints: number;
  resolved_complaints: number;
  critical_complaints: number;
  resolution_rate_percent: number;
  avg_resolution_hours: number;
  category_distribution: Array<{ category: string; count: number }>;
  monthly_trends: Array<{ month: string; submitted: number; resolved: number }>;
}

interface PredictiveInsights {
  methodology: string;
  hotspot_forecasts: Array<{
    zone_name: string;
    predicted_top_issue: string;
    historical_count: number;
    unresolved_count: number;
    forecast_risk_score: number;
  }>;
  preventive_recommendations: Array<{
    zone_name: string;
    priority: string;
    recommendation: string;
  }>;
}

export const AdminDashboard: React.FC = () => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"complaints" | "predictive" | "duplicates" | "audit">("complaints");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedWorker, setSelectedWorker] = useState<Record<string, string>>({});

  const { data: summary } = useQuery({
    queryKey: ["admin-summary"],
    queryFn: () => apiFetch<AnalyticsSummary>("/analytics/summary"),
  });

  const { data: predictive } = useQuery({
    queryKey: ["admin-predictive"],
    queryFn: () => apiFetch<PredictiveInsights>("/analytics/predictive"),
  });

  const { data: complaintsData } = useQuery({
    queryKey: ["admin-complaints", search, statusFilter],
    queryFn: () => {
      const qs = new URLSearchParams({ limit: "100" });
      if (search) qs.set("search", search);
      if (statusFilter) qs.set("status", statusFilter);
      return apiFetch<{ items: Complaint[]; total: number }>(`/complaints?${qs.toString()}`);
    },
  });

  const { data: workers = [] } = useQuery({
    queryKey: ["admin-workers"],
    queryFn: () => apiFetch<WorkerSummary[]>("/workers"),
  });

  const { data: duplicates = [] } = useQuery({
    queryKey: ["admin-duplicates"],
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          similarity_score: number;
          distance_meters: number;
          source: { tracking_code: string; title: string };
          candidate: { tracking_code: string; title: string };
        }>
      >("/admin/duplicates"),
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ["admin-audit"],
    queryFn: () =>
      apiFetch<Array<{ id: string; action: string; resource_type: string; created_at: string }>>("/admin/audit-logs"),
  });

  const assignWorker = async (complaintId: string) => {
    const workerId = selectedWorker[complaintId] || workers[0]?.id;
    if (!workerId) return;
    await apiFetch(`/complaints/${complaintId}/assign`, {
      method: "POST",
      body: JSON.stringify({ worker_id: workerId }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-complaints"] });
    queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
  };

  const updateStatus = async (complaintId: string, status: string) => {
    await apiFetch(`/complaints/${complaintId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-complaints"] });
    queryClient.invalidateQueries({ queryKey: ["admin-summary"] });
  };

  const mergeDuplicate = async (dupId: string) => {
    await apiFetch(`/admin/duplicates/${dupId}/merge`, { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["admin-duplicates"] });
    queryClient.invalidateQueries({ queryKey: ["admin-complaints"] });
  };

  const exportCsv = async () => {
    const token = getAccessToken();
    const base = import.meta.env.VITE_API_BASE_URL || "/api/v1";
    const res = await fetch(`${base}/admin/export/csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "civiceye_complaints_export.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const complaints = complaintsData?.items || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Municipal Admin Control Center</h1>
          <p className="text-sm text-slate-500">Live triage, worker dispatch, predictive hotspots, and audit governance.</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 dark:bg-electric-500 text-white text-xs font-semibold"
        >
          <Download className="w-4 h-4" /> Export CSV Report
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: "Total", value: summary?.total_complaints ?? "—" },
          { label: "New", value: summary?.new_complaints ?? "—" },
          { label: "Active", value: summary?.active_complaints ?? "—" },
          { label: "Resolved", value: summary?.resolved_complaints ?? "—" },
          { label: "Critical", value: summary?.critical_complaints ?? "—" },
          { label: "Avg Resolution", value: summary ? `${summary.avg_resolution_hours}h` : "—" },
        ].map((k) => (
          <div key={k.label} className="glass-card p-4">
            <div className="text-xs text-slate-500">{k.label}</div>
            <div className="text-2xl font-bold mt-1">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4">Historical Category Distribution</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.category_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4">Monthly Submission vs. Resolution Trends</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={summary?.monthly_trends || []}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="submitted" stroke="#2563EB" strokeWidth={2} />
                <Line type="monotone" dataKey="resolved" stroke="#14B8A6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: "complaints", label: "Complaints & Dispatch" },
          { id: "predictive", label: "Predictive Hotspots" },
          { id: "duplicates", label: `Duplicates (${duplicates.length})` },
          { id: "audit", label: "Audit Logs" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              tab === t.id
                ? "bg-electric-500 text-white"
                : "bg-slate-100 dark:bg-navy-900 text-slate-600 dark:text-slate-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "complaints" && (
        <div className="glass-card p-6 space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by tracking ID, title, or landmark..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="under_review">Under Review</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-3 pr-3">Tracking</th>
                  <th className="py-3 pr-3">Issue</th>
                  <th className="py-3 pr-3">Priority</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 pr-3">Assign Worker</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {complaints.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-3 font-mono font-semibold text-electric-600 dark:text-teal-400">
                      {c.tracking_code}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold">{c.title}</div>
                      <div className="text-slate-500">{c.category.name} • {c.ward_or_zone}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        value={c.status}
                        onChange={(e) => updateStatus(c.id, e.target.value)}
                        className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
                      >
                        <option value="submitted">Submitted</option>
                        <option value="under_review">Under Review</option>
                        <option value="assigned">Assigned</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedWorker[c.id] || workers[0]?.id || ""}
                          onChange={(e) => setSelectedWorker({ ...selectedWorker, [c.id]: e.target.value })}
                          className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
                        >
                          {workers.map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.employee_code} ({w.full_name.split(" ")[0]})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => assignWorker(c.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-electric-500 text-white font-semibold"
                        >
                          <UserPlus className="w-3 h-3" /> Dispatch
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "predictive" && predictive && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="glass-card p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="w-4 h-4 text-teal-500" /> Forecasted Zone Risk (Model Estimate)
            </div>
            <p className="text-xs text-slate-500">{predictive.methodology}</p>
            <div className="space-y-2.5 pt-2">
              {predictive.hotspot_forecasts.map((h) => (
                <div key={h.zone_name} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold">{h.zone_name}</div>
                    <div className="text-slate-500">
                      Top issue: {h.predicted_top_issue.replace("_", " ")} • {h.unresolved_count} open / {h.historical_count} total
                    </div>
                  </div>
                  <span className="font-bold text-rose-600">{h.forecast_risk_score}/100</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldAlert className="w-4 h-4 text-amber-500" /> Preventive Maintenance Recommendations
            </div>
            {predictive.preventive_recommendations.length === 0 ? (
              <p className="text-xs text-slate-500">No high-risk zones flagged right now.</p>
            ) : (
              predictive.preventive_recommendations.map((r) => (
                <div key={r.zone_name} className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 text-xs">
                  <div className="font-semibold">{r.zone_name} ({r.priority.toUpperCase()})</div>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{r.recommendation}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "duplicates" && (
        <div className="glass-card p-6 space-y-3">
          {duplicates.length === 0 ? (
            <p className="text-xs text-slate-500">No pending duplicate candidates.</p>
          ) : (
            duplicates.map((d) => (
              <div key={d.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-semibold">
                    {d.source.tracking_code} ↔ {d.candidate.tracking_code} ({Math.round(d.similarity_score * 100)}% match, {d.distance_meters}m)
                  </div>
                  <div className="text-slate-500 mt-1">
                    {d.source.title} / {d.candidate.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => mergeDuplicate(d.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-electric-500 text-white font-semibold"
                >
                  <GitMerge className="w-3.5 h-3.5" /> Approve Merge
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "audit" && (
        <div className="glass-card p-6 space-y-2">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2 border-b border-slate-100 dark:border-slate-800/70 flex items-center justify-between text-xs">
              <span className="font-mono font-semibold">{log.action}</span>
              <span className="text-slate-500">{log.resource_type} • {new Date(log.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
