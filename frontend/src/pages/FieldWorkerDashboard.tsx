import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, MapPin, Navigation, Upload, Wrench } from "lucide-react";
import { apiFetch } from "../services/api";
import { PriorityBadge, StatusBadge } from "../components/StatusBadge";
import type { ComplaintStatus, PriorityLevel } from "../types";

interface WorkerTask {
  assignment_id: string;
  is_active: boolean;
  instructions?: string;
  resolution_notes?: string;
  complaint: {
    id: string;
    tracking_code: string;
    title: string;
    description: string;
    status: ComplaintStatus;
    priority: PriorityLevel;
    category_name: string;
    latitude: number;
    longitude: number;
    address?: string;
    landmark?: string;
    ward_or_zone?: string;
  };
}

export const FieldWorkerDashboard: React.FC = () => {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["worker-tasks"],
    queryFn: () => apiFetch<WorkerTask[]>("/workers/my-tasks"),
  });

  const updateTask = async (assignmentId: string, status: "in_progress" | "resolved") => {
    await apiFetch(`/workers/tasks/${assignmentId}`, {
      method: "PATCH",
      body: JSON.stringify({ status, resolution_notes: notes[assignmentId] || undefined }),
    });
    queryClient.invalidateQueries({ queryKey: ["worker-tasks"] });
  };

  const uploadWorkPhoto = async (complaintId: string, mediaType: "before_photo" | "after_photo", file: File) => {
    const fd = new FormData();
    fd.append("media_type", mediaType);
    fd.append("file", file);
    await apiFetch(`/complaints/${complaintId}/media`, { method: "POST", body: fd });
    queryClient.invalidateQueries({ queryKey: ["worker-tasks"] });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Field Worker Operations</h1>
        <p className="text-sm text-slate-500">View your assigned tasks, navigate to sites, and upload resolution evidence.</p>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading assigned tasks...</p>
      ) : tasks.length === 0 ? (
        <div className="glass-card p-8 text-center text-sm text-slate-500">No tasks currently assigned to you.</div>
      ) : (
        <div className="space-y-4">
          {tasks.map((t) => (
            <div key={t.assignment_id} className="glass-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-mono font-semibold text-electric-500">{t.complaint.tracking_code}</span>
                  <h2 className="text-lg font-bold">{t.complaint.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={t.complaint.priority} />
                  <StatusBadge status={t.complaint.status} />
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300">{t.complaint.description}</p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-teal-500" />
                  {t.complaint.address || t.complaint.landmark || `${t.complaint.latitude}, ${t.complaint.longitude}`}
                </span>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${t.complaint.latitude}&mlon=${t.complaint.longitude}#map=16/${t.complaint.latitude}/${t.complaint.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-electric-500 font-semibold hover:underline"
                >
                  <Navigation className="w-3.5 h-3.5" /> Open Map Navigation
                </a>
              </div>

              {t.is_active && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <textarea
                    rows={2}
                    value={notes[t.assignment_id] || ""}
                    onChange={(e) => setNotes({ ...notes, [t.assignment_id]: e.target.value })}
                    placeholder="Enter field inspection or resolution notes..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Before Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && uploadWorkPhoto(t.complaint.id, "before_photo", e.target.files[0])}
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> After Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => e.target.files?.[0] && uploadWorkPhoto(t.complaint.id, "after_photo", e.target.files[0])}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => updateTask(t.assignment_id, "in_progress")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-semibold"
                    >
                      <Wrench className="w-3.5 h-3.5" /> Start Work
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTask(t.assignment_id, "resolved")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
