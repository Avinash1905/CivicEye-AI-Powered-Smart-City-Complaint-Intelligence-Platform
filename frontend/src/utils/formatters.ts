/** Shared formatting utilities for CivicEye UI components. */

export function formatLandmark(landmark?: string | null): string | null {
  if (!landmark || !landmark.trim()) return null;
  const trimmed = landmark.trim();
  return /^(near|opposite|behind|at|beside)\b/i.test(trimmed) ? trimmed : `Near ${trimmed}`;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
