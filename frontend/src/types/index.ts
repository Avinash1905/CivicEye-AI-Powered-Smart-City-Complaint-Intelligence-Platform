export type UserRole = "citizen" | "admin" | "worker";

export type ComplaintStatus =
  | "submitted"
  | "under_review"
  | "assigned"
  | "in_progress"
  | "resolved"
  | "rejected"
  | "reopened";

export type PriorityLevel = "low" | "medium" | "high" | "critical";

export interface UserSummary {
  id: string;
  email: string;
  full_name: string;
  phone?: string | null;
  role_name: UserRole;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  last_login_at?: string | null;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  department: string;
  sla_hours: number;
  default_priority: PriorityLevel;
  icon?: string | null;
  is_active: boolean;
}

export interface ComplaintMedia {
  id: string;
  media_type: string;
  file_name: string;
  file_path: string;
  mime_type: string;
  file_size_bytes: number;
  exif_latitude?: number | null;
  exif_longitude?: number | null;
  created_at: string;
}

export interface StatusHistoryItem {
  id: string;
  from_status?: string | null;
  to_status: ComplaintStatus;
  note?: string | null;
  is_internal: boolean;
  created_at: string;
}

export interface AssignmentItem {
  id: string;
  worker_id: string;
  worker_name?: string | null;
  worker_employee_code?: string | null;
  is_active: boolean;
  instructions?: string | null;
  resolution_notes?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
}

export interface FeedbackItem {
  id: string;
  rating: number;
  comment?: string | null;
  was_resolved_satisfactorily: boolean;
  created_at: string;
}

export interface Complaint {
  id: string;
  tracking_code: string;
  citizen_id: string;
  category: Category;
  title: string;
  description: string;
  status: ComplaintStatus;
  priority: PriorityLevel;
  severity_score: number;
  is_priority_overridden: boolean;
  latitude: number;
  longitude: number;
  address?: string | null;
  landmark?: string | null;
  ward_or_zone?: string | null;
  is_anonymous_public: boolean;
  is_demo_data: boolean;
  resolved_at?: string | null;
  created_at: string;
  updated_at: string;
  media: ComplaintMedia[];
  status_history: StatusHistoryItem[];
  assignments: AssignmentItem[];
  feedback?: FeedbackItem | null;
}

export interface NotificationItem {
  id: string;
  complaint_id?: string | null;
  notification_type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface WorkerSummary {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  employee_code: string;
  department: string;
  assigned_zone: string;
  specialization?: string | null;
  is_available: boolean;
  active_task_count: number;
}
