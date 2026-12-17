export type TicketStatus =
  | "open"
  | "in_progress"
  | "waiting_customer"
  | "resolved"
  | "closed";

export type TicketPriority = "critical" | "high" | "medium" | "low";

export type TicketCategory =
  | "bug"
  | "feature_request"
  | "account"
  | "billing"
  | "general"
  | "other";

export type TicketSource =
  | "portal"
  | "email"
  | "phone"
  | "walk_in"
  | "api"
  | "mobile_app";

export interface McpConnectionSummary {
  id: string;
  name?: string;
  endpoint_url?: string;
  status?: string;
  oauth_scopes?: string[];
  revision?: number;
}

export type ConnectionState =
  | "loading"
  | "connected"
  | "unconnected"
  | "needs_reauth"
  | "ambiguous"
  | "refused";

export interface ConnectionResolution {
  state: ConnectionState;
  connection: McpConnectionSummary | null;
  message?: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: number;
  subject: string;
  description: string | null;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  source: TicketSource;
  accountId: string | null;
  accountName: string | null;
  assignedTo: string | null;
  assigneeName: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  unreadCount: number;
  needsFollowUp: boolean;
  followUpAt: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface TicketStats {
  open: number;
  in_progress: number;
  waiting_customer: number;
  resolved: number;
  closed: number;
}

export interface TicketNote {
  id: string;
  entityType: string;
  entityId: string;
  body: string;
  isPinned: boolean;
  authorId: string | null;
  createdAt: string;
}

export interface InboxConversation {
  id: string;
  channel: string;
  status: string;
  contactId: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  accountId: string | null;
  accountName: string | null;
  unreadCount: number;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  assignedToId: string | null;
  createdAt: string;
}

export interface ConversationMessage {
  id: string;
  direction: string;
  senderType: string;
  senderName: string | null;
  body: string;
  createdAt: string;
}

export interface SupportContact {
  id: string;
  accountId: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  role: string | null;
  isPrimary: boolean;
  updatedAt: string | null;
}

export interface CreateTicketInput {
  subject: string;
  description?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
  source?: TicketSource;
  accountId?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export interface WriteOutcome<T> {
  ok: boolean;
  pendingApproval: boolean;
  approvalId: string | null;
  message: string | null;
  data: T;
}
