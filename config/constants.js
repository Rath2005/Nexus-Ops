/**
 * @file constants.js
 * @description Application-wide constants, enums, and magic values.
 * Single source of truth for all string literals used across the app.
 */

// ── User Roles ─────────────────────────────────────────────────────────────
const ROLES = {
  SUPER_ADMIN: 'super_admin',
  COMPANY_ADMIN: 'company_admin',
  HR: 'hr',
  FINANCE_MANAGER: 'finance_manager',
  PROJECT_MANAGER: 'project_manager',
  TEAM_LEAD: 'team_lead',
  EMPLOYEE: 'employee',
};

// ── Leave Types ────────────────────────────────────────────────────────────
const LEAVE_TYPES = {
  ANNUAL: 'annual',
  SICK: 'sick',
  MATERNITY: 'maternity',
  PATERNITY: 'paternity',
  UNPAID: 'unpaid',
  EMERGENCY: 'emergency',
  CASUAL: 'casual',
};

// ── Leave Status ───────────────────────────────────────────────────────────
const LEAVE_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
};

// ── Attendance Status ──────────────────────────────────────────────────────
const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  ABSENT: 'absent',
  HALF_DAY: 'half_day',
  LATE: 'late',
  ON_LEAVE: 'on_leave',
  HOLIDAY: 'holiday',
  WORK_FROM_HOME: 'work_from_home',
};

// ── Project Status ─────────────────────────────────────────────────────────
const PROJECT_STATUS = {
  PLANNING: 'planning',
  IN_PROGRESS: 'in_progress',
  ON_HOLD: 'on_hold',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  ARCHIVED: 'archived',
};

// ── Task Status (Kanban columns) ───────────────────────────────────────────
const TASK_STATUS = {
  BACKLOG: 'backlog',
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  IN_REVIEW: 'in_review',
  DONE: 'done',
};

// ── Task Priority ──────────────────────────────────────────────────────────
const TASK_PRIORITY = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

// ── Invoice Status ─────────────────────────────────────────────────────────
const INVOICE_STATUS = {
  DRAFT: 'draft',
  SENT: 'sent',
  VIEWED: 'viewed',
  PAID: 'paid',
  OVERDUE: 'overdue',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded',
};

// ── Expense Status ─────────────────────────────────────────────────────────
const EXPENSE_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  REIMBURSED: 'reimbursed',
};

// ── Expense Categories ─────────────────────────────────────────────────────
const EXPENSE_CATEGORIES = {
  TRAVEL: 'travel',
  OFFICE_SUPPLIES: 'office_supplies',
  UTILITIES: 'utilities',
  MARKETING: 'marketing',
  TRAINING: 'training',
  MEALS: 'meals',
  EQUIPMENT: 'equipment',
  SOFTWARE: 'software',
  OTHER: 'other',
};

// ── Asset Types ────────────────────────────────────────────────────────────
const ASSET_TYPES = {
  LAPTOP: 'laptop',
  DESKTOP: 'desktop',
  MOBILE: 'mobile',
  TABLET: 'tablet',
  MONITOR: 'monitor',
  KEYBOARD: 'keyboard',
  MOUSE: 'mouse',
  HEADSET: 'headset',
  PRINTER: 'printer',
  SERVER: 'server',
  NETWORKING: 'networking',
  OTHER: 'other',
};

// ── Asset Status ───────────────────────────────────────────────────────────
const ASSET_STATUS = {
  AVAILABLE: 'available',
  ASSIGNED: 'assigned',
  UNDER_MAINTENANCE: 'under_maintenance',
  RETIRED: 'retired',
  LOST: 'lost',
};

// ── Payment Methods ────────────────────────────────────────────────────────
const PAYMENT_METHODS = {
  BANK_TRANSFER: 'bank_transfer',
  CREDIT_CARD: 'credit_card',
  DEBIT_CARD: 'debit_card',
  CASH: 'cash',
  CHEQUE: 'cheque',
  CRYPTO: 'crypto',
  PAYPAL: 'paypal',
};

// ── Notification Types ─────────────────────────────────────────────────────
const NOTIFICATION_TYPES = {
  TASK_ASSIGNED: 'task_assigned',
  TASK_UPDATED: 'task_updated',
  TASK_DUE: 'task_due',
  LEAVE_REQUESTED: 'leave_requested',
  LEAVE_APPROVED: 'leave_approved',
  LEAVE_REJECTED: 'leave_rejected',
  PROJECT_CREATED: 'project_created',
  PROJECT_DEADLINE: 'project_deadline',
  INVOICE_CREATED: 'invoice_created',
  INVOICE_OVERDUE: 'invoice_overdue',
  EXPENSE_APPROVED: 'expense_approved',
  EXPENSE_REJECTED: 'expense_rejected',
  ASSET_ASSIGNED: 'asset_assigned',
  ANNOUNCEMENT: 'announcement',
  SYSTEM: 'system',
};

// ── Event Types ────────────────────────────────────────────────────────────
const EVENT_TYPES = {
  MEETING: 'meeting',
  DEADLINE: 'deadline',
  HOLIDAY: 'holiday',
  LEAVE: 'leave',
  REVIEW: 'review',
  TRAINING: 'training',
  OTHER: 'other',
};

// ── Recruitment Status ─────────────────────────────────────────────────────
const RECRUITMENT_STATUS = {
  OPEN: 'open',
  SCREENING: 'screening',
  INTERVIEWING: 'interviewing',
  OFFER_SENT: 'offer_sent',
  HIRED: 'hired',
  REJECTED: 'rejected',
  CLOSED: 'closed',
};

// ── Interview Status ───────────────────────────────────────────────────────
const INTERVIEW_STATUS = {
  SCHEDULED: 'scheduled',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
};

// ── Employee Status ────────────────────────────────────────────────────────
const EMPLOYEE_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  ON_LEAVE: 'on_leave',
  TERMINATED: 'terminated',
  RESIGNED: 'resigned',
  PROBATION: 'probation',
};

// ── Gender ─────────────────────────────────────────────────────────────────
const GENDER = {
  MALE: 'male',
  FEMALE: 'female',
  NON_BINARY: 'non_binary',
  PREFER_NOT: 'prefer_not_to_say',
};

// ── Employment Types ───────────────────────────────────────────────────────
const EMPLOYMENT_TYPES = {
  FULL_TIME: 'full_time',
  PART_TIME: 'part_time',
  CONTRACT: 'contract',
  FREELANCE: 'freelance',
  INTERN: 'intern',
};

// ── Audit Actions ──────────────────────────────────────────────────────────
const AUDIT_ACTIONS = {
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
  LOGIN: 'login',
  LOGOUT: 'logout',
  EXPORT: 'export',
  IMPORT: 'import',
  PASSWORD_CHANGE: 'password_change',
  PERMISSION_CHANGE: 'permission_change',
};

// ── Purchase Order Status ──────────────────────────────────────────────────
const PO_STATUS = {
  DRAFT: 'draft',
  SUBMITTED: 'submitted',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  ORDERED: 'ordered',
  RECEIVED: 'received',
  CANCELLED: 'cancelled',
};

// ── Milestone Status ───────────────────────────────────────────────────────
const MILESTONE_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  MISSED: 'missed',
};

// ── Budget Period ──────────────────────────────────────────────────────────
const BUDGET_PERIOD = {
  MONTHLY: 'monthly',
  QUARTERLY: 'quarterly',
  ANNUAL: 'annual',
  PROJECT: 'project',
};

module.exports = {
  ROLES,
  LEAVE_TYPES,
  LEAVE_STATUS,
  ATTENDANCE_STATUS,
  PROJECT_STATUS,
  TASK_STATUS,
  TASK_PRIORITY,
  INVOICE_STATUS,
  EXPENSE_STATUS,
  EXPENSE_CATEGORIES,
  ASSET_TYPES,
  ASSET_STATUS,
  PAYMENT_METHODS,
  NOTIFICATION_TYPES,
  EVENT_TYPES,
  RECRUITMENT_STATUS,
  INTERVIEW_STATUS,
  EMPLOYEE_STATUS,
  GENDER,
  EMPLOYMENT_TYPES,
  AUDIT_ACTIONS,
  PO_STATUS,
  MILESTONE_STATUS,
  BUDGET_PERIOD,
};
