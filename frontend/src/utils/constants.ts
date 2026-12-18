import type { ComplaintStatus } from "../types";

export const MUNICIPAL_ZONES = [
  "Downtown District",
  "North Corridor",
  "West End",
  "East Hub",
  "South Sector",
] as const;

export const STATUS_LABELS: Record<ComplaintStatus, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  assigned: "Assigned",
  in_progress: "In Progress",
  resolved: "Resolved",
  rejected: "Rejected",
  reopened: "Reopened",
};
