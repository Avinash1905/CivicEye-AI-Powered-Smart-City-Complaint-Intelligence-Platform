import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Paperclip,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wrench,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { apiFetch } from "../services/api";
import { PriorityBadge, StatusBadge } from "../components/StatusBadge";
import type { Complaint } from "../types";

const PIE_COLORS = ["#2563EB", "#14B8A6", "#F59E0B", "#E11D48", "#6366F1", "#10B981"];

export const CitizenDashboard: React.FC = () => {
  const { user } = useAuth();
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { data: myData } = useQuery({
    queryKey: ["my-complaints"],
    queryFn: () => apiFetch<{ items: Complaint[]; total: number }>("/complaints?mine=true&limit=100"),
  });

  const { data: cityData, isLoading } = useQuery({
    queryKey: ["city-complaints"],
    queryFn: () => apiFetch<{ items: Complaint[]; total: number }>("/complaints?limit=100"),
  });

  const myComplaints = myData?.items || [];
  const cityComplaints = cityData?.items || [];
  const activeList = scope === "mine" ? myComplaints : cityComplaints;

  const filteredList = useMemo(() => {
    return activeList.filter((c) => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.tracking_code.toLowerCase().includes(q) ||
          c.category.name.toLowerCase().includes(q) ||
          (c.landmark || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeList, search, statusFilter]);

  const total = activeList.length;
  const pending = activeList.filter((c) => ["submitted", "under_review"].includes(c.status)).length;
  const inProgress = activeList.filter((c) => ["assigned", "in_progress", "reopened"].includes(c.status)).length;
  const resolved = activeList.filter((c) => c.status === "resolved").length;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

  const statusChartData = [
    { name: "Pending", count: pending },
    { name: "In Progress", count: inProgress },
    { name: "Resolved", count: resolved },
  ];

  const categoryChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    activeList.forEach((c) => {
      const name = c.category.name.split("&")[0].trim();
      counts[name] = (counts[name] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [activeList]);

  const recentEvents = useMemo(() => {
    const events: Array<{
      id: string;
      tracking_code: string;
      complaint_id: string;
      status: string;
      note: string;
      created_at: string;
    }> = [];
    activeList.slice(0, 8).forEach((c) => {
      const latest = c.status_history[c.status_history.length - 1];
      if (latest) {
        events.push({
          id: latest.id,
          tracking_code: c.tracking_code,
          complaint_id: c.id,
          status: latest.to_status,
          note: latest.note || c.title,
          created_at: latest.created_at,
        });
      }
    });
    return events.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5);
  }, [activeList]);

  const formatLandmark = (landmark?: string | null) => {
    if (!landmark) return null;
    return /^(near|opposite|behind|at)\b/i.test(landmark.trim()) ? landmark : `Near ${landmark}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 text-white p-6 sm:p-8 shadow-md relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(37,99,235,0.35),transparent_50%),radial-gradient(circle_at_bottom_left,_rgba(20,184,166,0.20),transparent_40%)]" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-teal-300 text-xs font-medium mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Citizen Intelligence Workspace
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, {user?.full_name || "Citizen"}
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Monitor your personal submissions, inspect live citywide infrastructure issues, and track municipal
              response times.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/map"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold transition-colors"
            >
              <MapPin className="w-4 h-4 text-teal-300" /> City Map
            </Link>
            <Link
              to="/report"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white font-semibold text-sm shadow-lg shadow-blue-950/50 transition-colors"
            >
              <PlusCircle className="w-4 h-4" /> Report New Issue
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: scope === "mine" ? "My Reports" : "Citywide Reports", value: total, sub: `${myComplaints.length} submitted by you`, icon: FileText, bg: "bg-blue-500/10 text-electric-500" },
          { label: "Pending Review", value: pending, sub: "Awaiting triage or dispatch", icon: Clock, bg: "bg-amber-500/10 text-amber-500" },
          { label: "Active Field Work", value: inProgress, sub: "Assigned or in progress", icon: Wrench, bg: "bg-indigo-500/10 text-indigo-500" },
          { label: "Resolved Issues", value: resolved, sub: `${resolutionRate}% completion rate`, icon: CheckCircle2, bg: "bg-emerald-500/10 text-emerald-500" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="glass-card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                <div className={`p-2 rounded-xl ${kpi.bg}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 text-3xl font-bold tracking-tight">{kpi.value}</div>
              <div className="mt-1 text-[11px] text-slate-500">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4">Status Distribution</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4">Issues by Category</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryChartData} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72} paddingAngle={3}>
                  {categoryChartData.map((_, index) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="w-4 h-4 text-teal-500" /> Recent Activity Feed
          </div>
          <div className="space-y-3">
            {recentEvents.length === 0 ? (
              <p className="text-xs text-slate-500">No recent updates yet.</p>
            ) : (
              recentEvents.map((ev) => (
                <Link
                  key={ev.id}
                  to={`/complaints/${ev.complaint_id}`}
                  className="block p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950/70 border border-slate-200/70 dark:border-slate-800 hover:border-electric-500/40 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-electric-500">{ev.tracking_code}</span>
                    <span className="capitalize text-[11px] text-slate-500">{ev.status.replace("_", " ")}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 mt-1 line-clamp-1">{ev.note}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Main Feed + Filters */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 lg:col-span-2 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  scope === "all" ? "bg-white dark:bg-navy-800 shadow-sm" : "text-slate-500"
                }`}
              >
                Citywide Feed ({cityComplaints.length})
              </button>
              <button
                type="button"
                onClick={() => setScope("mine")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  scope === "mine" ? "bg-white dark:bg-navy-800 shadow-sm" : "text-slate-500"
                }`}
              >
                My Reports ({myComplaints.length})
              </button>
            </div>

            <div className="flex flex-wrap gap-2 flex-1 sm:flex-initial">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID or title..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
              >
                <option value="">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="assigned">Assigned</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>

          {isLoading ? (
            <p className="text-sm text-slate-500">Loading complaints...</p>
          ) : filteredList.length === 0 ? (
            <div className="text-center py-12 text-sm text-slate-500">
              {scope === "mine"
                ? "You haven't submitted a personal complaint yet."
                : "No complaints match your current filters."}{" "}
              <Link to="/report" className="text-electric-500 font-semibold hover:underline">
                Report a new issue
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-3">
              {filteredList.map((c) => {
                const landmarkText = formatLandmark(c.landmark);
                const worker = c.assignments.find((a) => a.is_active) || c.assignments[0];
                return (
                  <Link
                    key={c.id}
                    to={`/complaints/${c.id}`}
                    className="block p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-electric-500/60 hover:bg-slate-50/60 dark:hover:bg-navy-950/50 transition-all"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-electric-500/10 text-electric-600 dark:text-teal-400">
                          {c.tracking_code}
                        </span>
                        <span className="text-sm font-semibold">{c.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <PriorityBadge priority={c.priority} />
                        <StatusBadge status={c.status} />
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-2 line-clamp-2">{c.description}</p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{c.category.name}</span>
                        {landmarkText && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-teal-500" /> {landmarkText}
                          </span>
                        )}
                        {worker && (
                          <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                            <UserCheck className="w-3 h-3" /> {worker.worker_name || worker.worker_employee_code}
                          </span>
                        )}
                        {c.media.length > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Paperclip className="w-3 h-3" /> {c.media.length} media
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span>Severity {Math.round(c.severity_score)}/100</span>
                        <span>•</span>
                        <span>{new Date(c.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Info & SLA Card */}
        <div className="space-y-6">
          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> Municipal SLA Targets
            </div>
            <div className="space-y-2.5 text-xs">
              {[
                { tier: "Critical / Flood / Safety", sla: "12 hours response", color: "bg-rose-500" },
                { tier: "High / Potholes & Water Leaks", sla: "24–48 hours response", color: "bg-amber-500" },
                { tier: "Medium / Sanitation & Lighting", sla: "48 hours response", color: "bg-sky-500" },
                { tier: "Low / General Maintenance", sla: "72 hours response", color: "bg-slate-400" },
              ].map((item) => (
                <div key={item.tier} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950/60">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span className="font-medium">{item.tier}</span>
                  </div>
                  <span className="text-slate-500">{item.sla}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
