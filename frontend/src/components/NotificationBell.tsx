import React, { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, getAccessToken } from "../services/api";
import type { NotificationItem } from "../types";

export const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => apiFetch<{ unread_count: number; items: NotificationItem[] }>("/notifications"),
    refetchInterval: 30000,
  });

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    const wsBase = import.meta.env.VITE_WS_BASE_URL || `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/api/v1`;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(`${wsBase}/notifications/ws?token=${encodeURIComponent(token)}`);
      ws.onmessage = () => {
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
      };
    } catch {
      // fallback to polling
    }
    return () => {
      ws?.close();
    };
  }, [queryClient]);

  const markAllRead = async () => {
    await apiFetch("/notifications/read-all", { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const unread = data?.unread_count || 0;
  const items = data?.items || [];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
      >
        <Bell className="w-4 h-4 text-slate-700 dark:text-slate-200" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-card p-3 z-50 shadow-xl">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-slate-800">
            <span className="text-sm font-semibold">Notifications</span>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs text-electric-500 hover:underline inline-flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2">
            {items.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No notifications yet.</p>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`p-2.5 rounded-xl text-xs border ${
                    n.is_read
                      ? "border-slate-100 dark:border-slate-800/60 opacity-75"
                      : "border-electric-500/30 bg-electric-500/5"
                  }`}
                >
                  <div className="font-semibold text-slate-900 dark:text-white">{n.title}</div>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
