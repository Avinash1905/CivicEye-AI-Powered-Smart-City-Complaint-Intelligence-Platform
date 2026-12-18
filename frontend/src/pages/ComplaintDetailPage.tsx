import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, RotateCcw, Star, UserCheck } from "lucide-react";
import { apiFetch } from "../services/api";
import { PriorityBadge, StatusBadge } from "../components/StatusBadge";
import type { Complaint } from "../types";

export const ComplaintDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingFb, setSubmittingFb] = useState(false);

  const { data: complaint, isLoading } = useQuery({
    queryKey: ["complaint", id],
    queryFn: () => apiFetch<Complaint>(`/complaints/${id}`),
    enabled: Boolean(id),
  });

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmittingFb(true);
    try {
      await apiFetch(`/complaints/${id}/feedback`, {
        method: "POST",
        body: JSON.stringify({ rating, comment, was_resolved_satisfactorily: rating >= 3 }),
      });
      queryClient.invalidateQueries({ queryKey: ["complaint", id] });
    } finally {
      setSubmittingFb(false);
    }
  };

  const reopenComplaint = async () => {
    if (!id) return;
    await apiFetch(`/complaints/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "reopened", note: "Reopened by citizen for follow-up." }),
    });
    queryClient.invalidateQueries({ queryKey: ["complaint", id] });
  };

  if (isLoading || !complaint) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-slate-500">Loading complaint details...</div>;
  }

  const activeWorker = complaint.assignments.find((a) => a.is_active) || complaint.assignments[0];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-mono font-semibold text-electric-500">{complaint.tracking_code}</span>
            <h1 className="text-2xl font-bold mt-1">{complaint.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={complaint.priority} />
            <StatusBadge status={complaint.status} />
          </div>
        </div>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{complaint.description}</p>

        <div className="mt-5 flex flex-wrap gap-6 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-teal-500" />
            {complaint.address || complaint.landmark || `${complaint.latitude}, ${complaint.longitude}`}
          </span>
          <span>Category: {complaint.category.name}</span>
          <span>Severity Score: {complaint.severity_score}/100</span>
        </div>

        {complaint.status === "resolved" && (
          <button
            type="button"
            onClick={reopenComplaint}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:underline"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Issue not resolved? Reopen Complaint
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Status Timeline */}
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4">Status Timeline</h2>
          <ol className="space-y-4 border-l-2 border-slate-200 dark:border-slate-800 pl-4">
            {complaint.status_history.map((h) => (
              <li key={h.id} className="text-xs">
                <div className="font-semibold capitalize">{h.to_status.replace("_", " ")}</div>
                {h.note && <p className="text-slate-500 mt-0.5">{h.note}</p>}
                <div className="text-[11px] text-slate-400 mt-0.5">{new Date(h.created_at).toLocaleString()}</div>
              </li>
            ))}
          </ol>
        </div>

        {/* Assigned Worker & Feedback */}
        <div className="space-y-6">
          <div className="glass-card p-6">
            <h2 className="text-sm font-semibold mb-3">Assigned Field Personnel</h2>
            {activeWorker ? (
              <div className="flex items-center gap-3 text-sm">
                <UserCheck className="w-5 h-5 text-teal-500" />
                <div>
                  <div className="font-semibold">{activeWorker.worker_name || "Assigned Technician"}</div>
                  <div className="text-xs text-slate-500">Badge: {activeWorker.worker_employee_code}</div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Awaiting municipal dispatch assignment.</p>
            )}
          </div>

          {complaint.status === "resolved" && (
            <div className="glass-card p-6">
              <h2 className="text-sm font-semibold mb-3">Resolution Feedback</h2>
              {complaint.feedback ? (
                <div className="text-xs space-y-1">
                  <div className="flex items-center gap-1 text-amber-500 font-semibold">
                    <Star className="w-4 h-4 fill-amber-500" /> {complaint.feedback.rating} / 5
                  </div>
                  {complaint.feedback.comment && <p className="text-slate-600 dark:text-slate-300">{complaint.feedback.comment}</p>}
                </div>
              ) : (
                <form onSubmit={submitFeedback} className="space-y-3">
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} Stars</option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your feedback on the resolution..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={submittingFb}
                    className="px-4 py-2 rounded-xl bg-electric-500 text-white text-xs font-semibold"
                  >
                    Submit Feedback
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {complaint.media.length > 0 && (
        <div className="glass-card p-6">
          <h2 className="text-sm font-semibold mb-4">Uploaded Evidence</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {complaint.media.map((m) => (
              <div key={m.id} className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 p-2">
                {m.mime_type.startsWith("image/") ? (
                  <img src={m.file_path} alt={m.file_name} className="w-full h-40 object-cover rounded-lg" />
                ) : (
                  <div className="p-4 text-xs font-medium">{m.file_name} ({m.media_type})</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
