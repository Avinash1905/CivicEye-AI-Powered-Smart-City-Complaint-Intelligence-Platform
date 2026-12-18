import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Clock, CheckCircle2, FileText, PlusCircle, Wrench } from "lucide-react";
import { apiFetch } from "../services/api";
import { PriorityBadge, StatusBadge } from "../components/StatusBadge";
import type { Complaint } from "../types";

export const CitizenDashboard: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["my-complaints"],
    queryFn: () => apiFetch<{ items: Complaint[]; total: number }>("/complaints?mine=true&limit=100"),
  });

  const complaints = data?.items || [];
  const total = complaints.length;
  const pending = complaints.filter((c) => ["submitted", "under_review"].includes(c.status)).length;
  const inProgress = complaints.filter((c) => ["assigned", "in_progress", "reopened"].includes(c.status)).length;
  const resolved = complaints.filter((c) => c.status === "resolved").length;

  const chartData = [
    { name: "Pending", count: pending },
    { name: "In Progress", count: inProgress },
    { name: "Resolved", count: resolved },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Citizen Dashboard</h1>
          <p className="text-sm text-slate-500">Track your submitted civic reports and resolution progress.</p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-electric-500 hover:bg-electric-600 text-white font-semibold text-sm shadow-sm"
        >
          <PlusCircle className="w-4 h-4" /> Report New Issue
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Submitted", value: total, icon: FileText, color: "text-electric-500" },
          { label: "Pending Review", value: pending, icon: Clock, color: "text-amber-500" },
          { label: "In Progress", value: inProgress, icon: Wrench, color: "text-indigo-500" },
          { label: "Resolved", value: resolved, icon: CheckCircle2, color: "text-emerald-500" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="glass-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <div className="mt-2 text-3xl font-bold">{kpi.value}</div>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Status Chart */}
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4">Complaint Status Overview</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Complaint History */}
        <div className="glass-card p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold mb-4">Personal Complaint History</h2>
          {isLoading ? (
            <p className="text-sm text-slate-500">Loading your complaints...</p>
          ) : complaints.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-500">
              No complaints submitted yet.{" "}
              <Link to="/report" className="text-electric-500 font-medium hover:underline">
                Submit your first report
              </Link>
              .
            </div>
          ) : (
            <div className="space-y-3">
              {complaints.map((c) => (
                <Link
                  key={c.id}
                  to={`/complaints/${c.id}`}
                  className="block p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-electric-500/50 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-electric-600 dark:text-teal-400">
                        {c.tracking_code}
                      </span>
                      <span className="text-sm font-semibold">{c.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span>{c.category.name}</span>
                    {c.landmark && <span>Near {c.landmark}</span>}
                    <span>{new Date(c.created_at).toLocaleDateString()}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
