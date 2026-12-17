import type { HostCall, Section } from "../bridge/services";
import type {
  ConnectionResolution,
  ConversationMessage,
  CreateTicketInput,
  InboxConversation,
  McpConnectionSummary,
  SupportContact,
  SupportTicket,
  TicketCategory,
  TicketNote,
  TicketPriority,
  TicketSource,
  TicketStats,
  TicketStatus,
  WriteOutcome,
} from "./types";

export const FAVCRM_PUBLIC_MCP_ENDPOINT = "https://api.favcrm.io/mcp/oauth";
export const FAVCRM_CONNECTION_NAME = "FavCRM";
export const FAVCRM_HELPDESK_READ_SCOPES = [
  "crm:read",
  "contacts:read",
  "conversations:read",
] as const;
export const FAVCRM_HELPDESK_SCOPES = [
  "crm:read",
  "crm:write",
  "contacts:read",
  "contacts:write",
  "conversations:read",
] as const;

let keySeq = 0;
export function nextIdempotencyKey(prefix = "hlp"): string {
  keySeq += 1;
  const g = typeof globalThis !== "undefined" ? globalThis : undefined;
  const uuid =
    g && typeof g.crypto?.randomUUID === "function"
      ? g.crypto.randomUUID()
      : `${Date.now().toString(36)}-${keySeq}`;
  return `${prefix}-${uuid}`;
}

function activeScopes(connection: McpConnectionSummary | null): string[] {
  if (!connection || connection.status !== "active") return [];
  return Array.isArray(connection.oauth_scopes) ? connection.oauth_scopes : [];
}

export function hasCrmReadScope(connection: McpConnectionSummary | null): boolean {
  return activeScopes(connection).includes("crm:read");
}

export function hasCrmWriteScope(connection: McpConnectionSummary | null): boolean {
  return activeScopes(connection).includes("crm:write");
}

export function hasContactsReadScope(connection: McpConnectionSummary | null): boolean {
  return activeScopes(connection).includes("contacts:read");
}

export function hasContactsWriteScope(connection: McpConnectionSummary | null): boolean {
  return activeScopes(connection).includes("contacts:write");
}

export function hasConversationsReadScope(connection: McpConnectionSummary | null): boolean {
  return activeScopes(connection).includes("conversations:read");
}

export function hasAnyReadScope(connection: McpConnectionSummary | null): boolean {
  return (
    hasCrmReadScope(connection) ||
    hasContactsReadScope(connection) ||
    hasConversationsReadScope(connection)
  );
}

export function hasFullWriteScopes(connection: McpConnectionSummary | null): boolean {
  return hasCrmWriteScope(connection) && hasContactsWriteScope(connection);
}

export function isModuleDisabledError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /module.*disabled|ticket.*disabled|crm.*disabled|MODULE_DISABLED|not enabled|403|forbidden|insufficient.*scope/i.test(
    msg,
  );
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : v === null || v === undefined ? fallback : String(v);
}

function asNullableString(v: unknown): string | null {
  return typeof v === "string" && v.trim().length > 0 ? v.trim() : null;
}

function asNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asBool(v: unknown, fallback = false): boolean {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "true") return true;
  if (v === 0 || v === "false") return false;
  return fallback;
}

export function unwrapMcpToolResult(response: unknown): Record<string, unknown> {
  const root = asRecord(response);
  const result = asRecord(root?.result) ?? root;
  if (!result) throw new Error("Empty provider response");
  if (result.is_error === true || root?.is_error === true) {
    const content = Array.isArray(result.content) ? result.content : [];
    const text = content
      .map((item) => asRecord(item)?.text)
      .filter((t): t is string => typeof t === "string")
      .join(" ");
    throw new Error(text || "External provider returned an error");
  }
  const structured = asRecord(result.structured_content);
  if (structured) return structured;
  const content = Array.isArray(result.content) ? result.content : [];
  for (const item of content) {
    const entry = asRecord(item);
    if (entry && typeof entry.text === "string") {
      try {
        const parsed = JSON.parse(entry.text) as unknown;
        const obj = asRecord(parsed);
        if (obj) return obj;
        if (Array.isArray(parsed)) return { items: parsed };
      } catch {
        // ignore non-JSON text blocks
      }
    }
  }
  return result;
}

function extractArray(unwrapped: Record<string, unknown>, ...keys: string[]): unknown[] {
  if (Array.isArray(unwrapped.items)) return unwrapped.items;
  if (Array.isArray(unwrapped.data)) return unwrapped.data;
  const dataObj = asRecord(unwrapped.data);
  if (dataObj && Array.isArray(dataObj.items)) return dataObj.items;
  for (const k of keys) {
    if (dataObj && Array.isArray(dataObj[k])) return dataObj[k] as unknown[];
    if (Array.isArray(unwrapped[k])) return unwrapped[k] as unknown[];
  }
  return [];
}

function extractObject(unwrapped: Record<string, unknown>): Record<string, unknown> {
  return asRecord(unwrapped.data) ?? unwrapped;
}

function extractPendingApproval(unwrapped: Record<string, unknown>): {
  pending: boolean;
  approvalId: string | null;
  message: string | null;
} {
  const data = extractObject(unwrapped);
  const status = asString(data.status ?? unwrapped.status, "").toLowerCase();
  const approvalId = asNullableString(
    data.approvalId ??
      data.approval_id ??
      data.actionApprovalId ??
      unwrapped.approvalId ??
      unwrapped.approval_id,
  );
  const message = asNullableString(data.message ?? unwrapped.message ?? data.summary);
  return {
    pending:
      status === "pending_approval" ||
      status === "pending_review" ||
      unwrapped.pendingApproval === true ||
      Boolean(approvalId && status !== "executed" && status !== "completed"),
    approvalId,
    message,
  };
}

function normalizeTicketStatus(raw: unknown): TicketStatus {
  const s = asString(raw, "open").toLowerCase();
  if (
    s === "in_progress" ||
    s === "waiting_customer" ||
    s === "resolved" ||
    s === "closed"
  ) {
    return s;
  }
  return "open";
}

function normalizeTicketPriority(raw: unknown): TicketPriority {
  const s = asString(raw, "medium").toLowerCase();
  if (s === "critical" || s === "high" || s === "low") return s;
  return "medium";
}

function normalizeTicketCategory(raw: unknown): TicketCategory {
  const s = asString(raw, "general").toLowerCase();
  if (
    s === "bug" ||
    s === "feature_request" ||
    s === "account" ||
    s === "billing" ||
    s === "other"
  ) {
    return s;
  }
  return "general";
}

function normalizeTicketSource(raw: unknown): TicketSource {
  const s = asString(raw, "portal").toLowerCase();
  if (s === "email" || s === "phone" || s === "walk_in" || s === "api" || s === "mobile_app") {
    return s;
  }
  return "portal";
}

function mapTicket(raw: unknown): SupportTicket | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.ticketId);
  if (!r || !id) return null;
  return {
    id,
    ticketNumber: asNumber(r.ticketNumber ?? r.ticket_number, 0),
    subject: asString(r.subject, `Ticket ${id}`),
    description: asNullableString(r.description),
    category: normalizeTicketCategory(r.category),
    priority: normalizeTicketPriority(r.priority),
    status: normalizeTicketStatus(r.status),
    source: normalizeTicketSource(r.source),
    accountId: asNullableString(r.accountId ?? r.account_id),
    accountName: asNullableString(r.accountName ?? r.account_name),
    assignedTo: asNullableString(r.assignedTo ?? r.assigned_to),
    assigneeName: asNullableString(r.assigneeName ?? r.assignee_name),
    contactName: asNullableString(r.contactName ?? r.contact_name),
    contactEmail: asNullableString(r.contactEmail ?? r.contact_email),
    contactPhone: asNullableString(r.contactPhone ?? r.contact_phone),
    unreadCount: asNumber(r.unreadCount ?? r.unread_count, 0),
    needsFollowUp: asBool(r.needsFollowUp ?? r.needs_follow_up, false),
    followUpAt: asNullableString(r.followUpAt ?? r.follow_up_at),
    createdAt: asString(r.createdAt ?? r.created_at, ""),
    updatedAt: asNullableString(r.updatedAt ?? r.updated_at),
  };
}

function mapNote(raw: unknown): TicketNote | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.noteId);
  if (!r || !id) return null;
  return {
    id,
    entityType: asString(r.entityType ?? r.entity_type, "ticket"),
    entityId: asString(r.entityId ?? r.entity_id, ""),
    body: asString(r.body, ""),
    isPinned: asBool(r.isPinned ?? r.is_pinned, false),
    authorId: asNullableString(r.authorId ?? r.author_id),
    createdAt: asString(r.createdAt ?? r.created_at, ""),
  };
}

function mapConversation(raw: unknown): InboxConversation | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.conversationId);
  if (!r || !id) return null;
  return {
    id,
    channel: asString(r.channel, "whatsapp").toLowerCase(),
    status: asString(r.status, "active").toLowerCase(),
    contactId: asNullableString(r.contactId ?? r.contact_id),
    contactName: asNullableString(r.contactName ?? r.contact_name),
    contactEmail: asNullableString(r.contactEmail ?? r.contact_email),
    contactPhone: asNullableString(r.contactPhone ?? r.contact_phone),
    accountId: asNullableString(r.accountId ?? r.account_id),
    accountName: asNullableString(r.accountName ?? r.account_name),
    unreadCount: asNumber(r.unreadCount ?? r.unread_count, 0),
    lastMessagePreview: asNullableString(
      r.lastMessagePreview ?? r.last_message_preview ?? r.lastMessage,
    ),
    lastMessageAt: asNullableString(r.lastMessageAt ?? r.last_message_at),
    assignedToId: asNullableString(r.assignedToId ?? r.assigned_to_id),
    createdAt: asString(r.createdAt ?? r.created_at, ""),
  };
}

function mapMessage(raw: unknown): ConversationMessage | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.messageId);
  if (!r || !id) return null;
  return {
    id,
    direction: asString(r.direction, "inbound"),
    senderType: asString(r.senderType ?? r.sender_type, "customer"),
    senderName: asNullableString(r.senderName ?? r.sender_name),
    body: asString(r.body ?? r.text, ""),
    createdAt: asString(r.createdAt ?? r.created_at, ""),
  };
}

function mapContact(raw: unknown): SupportContact | null {
  const r = asRecord(raw);
  const id = asNullableString(r?.id ?? r?.contactId);
  if (!r || !id) return null;
  return {
    id,
    accountId: asNullableString(r.accountId ?? r.account_id),
    name: asString(r.name, id),
    email: asNullableString(r.email),
    phone: asNullableString(r.phone),
    role: asNullableString(r.role),
    isPrimary: asBool(r.isPrimary ?? r.is_primary, false),
    updatedAt: asNullableString(r.updatedAt ?? r.updated_at),
  };
}

export function resolveFavCrmConnection(
  connections: readonly McpConnectionSummary[],
): ConnectionResolution {
  const normalized = connections.filter((c) => {
    const endpoint = String(c.endpoint_url ?? "").replace(/\/+$/, "");
    return endpoint === FAVCRM_PUBLIC_MCP_ENDPOINT;
  });
  if (normalized.length === 0) {
    return { state: "unconnected", connection: null };
  }
  const active = normalized.filter((c) => c.status === "active");
  if (active.length > 1) {
    return {
      state: "ambiguous",
      connection: active[0] ?? null,
      message: "Multiple active provider connectors match this workspace.",
    };
  }
  if (active.length === 1) {
    const conn = active[0];
    if (!hasAnyReadScope(conn)) {
      return { state: "needs_reauth", connection: conn };
    }
    return { state: "connected", connection: conn };
  }
  return { state: "needs_reauth", connection: normalized[0] ?? null };
}

export function filterTickets(
  tickets: readonly SupportTicket[],
  search: string,
  statusFilter: "all" | TicketStatus,
  priorityFilter: "all" | TicketPriority,
): SupportTicket[] {
  const q = search.trim().toLowerCase();
  return tickets.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
    if (!q) return true;
    return (
      t.subject.toLowerCase().includes(q) ||
      String(t.ticketNumber).includes(q) ||
      (t.contactName ?? "").toLowerCase().includes(q) ||
      (t.accountName ?? "").toLowerCase().includes(q)
    );
  });
}

export function filterConversations(
  conversations: readonly InboxConversation[],
  search: string,
  channelFilter: string,
): InboxConversation[] {
  const q = search.trim().toLowerCase();
  return conversations.filter((c) => {
    if (channelFilter !== "all" && c.channel !== channelFilter) return false;
    if (!q) return true;
    return (
      (c.contactName ?? "").toLowerCase().includes(q) ||
      (c.contactEmail ?? "").toLowerCase().includes(q) ||
      (c.accountName ?? "").toLowerCase().includes(q) ||
      (c.lastMessagePreview ?? "").toLowerCase().includes(q)
    );
  });
}

export function filterContacts(
  contacts: readonly SupportContact[],
  search: string,
): SupportContact[] {
  const q = search.trim().toLowerCase();
  if (!q) return [...contacts];
  return contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.email ?? "").toLowerCase().includes(q) ||
      (c.phone ?? "").toLowerCase().includes(q) ||
      (c.role ?? "").toLowerCase().includes(q),
  );
}

export type ConnectionTarget = { id: string; revision?: number };

export function createFavcrmMcpAdapter(call: HostCall) {
  const runRead = async (
    target: ConnectionTarget,
    toolName: string,
    args: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> => {
    const raw = await call(
      "mcp.call",
      {
        connection_id: target.id,
        tool_name: "execute_tool",
        arguments: { toolName, arguments: args },
        ...(target.revision !== undefined ? { expected_revision: target.revision } : {}),
      },
      { keepAliveOnForbidden: true },
    );
    return unwrapMcpToolResult(raw);
  };

  const runWrite = async (
    target: ConnectionTarget,
    toolName: string,
    args: Record<string, unknown>,
    idempotencyPrefix: string,
  ): Promise<Record<string, unknown>> => {
    const idempotencyKey = nextIdempotencyKey(idempotencyPrefix);
    const raw = await call(
      "mcp.write",
      {
        connection_id: target.id,
        tool_name: "request_action",
        arguments: { toolName, arguments: args, idempotencyKey },
        ...(target.revision !== undefined ? { expected_revision: target.revision } : {}),
        idempotency_key: idempotencyKey,
      },
      { keepAliveOnForbidden: true },
    );
    return unwrapMcpToolResult(raw);
  };

  const toOutcome = <T>(
    unwrapped: Record<string, unknown>,
    mapper: (data: Record<string, unknown>) => T,
  ): WriteOutcome<T> => {
    const approval = extractPendingApproval(unwrapped);
    const data = extractObject(unwrapped);
    return {
      ok: true,
      pendingApproval: approval.pending,
      approvalId: approval.approvalId,
      message: approval.message,
      data: mapper(data),
    };
  };

  return {
    async listConnections(): Promise<ConnectionResolution> {
      try {
        const res = asRecord(
          await call(
            "mcp.connections.list",
            { endpoint_url: FAVCRM_PUBLIC_MCP_ENDPOINT },
            { keepAliveOnForbidden: true },
          ),
        );
        const rows = Array.isArray(res?.connections)
          ? (res.connections as McpConnectionSummary[])
          : [];
        return resolveFavCrmConnection(rows);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not check external connections.";
        return { state: "refused", connection: null, message: msg };
      }
    },

    /**
     * Omit connection_id when requesting required_scopes so Cadence starts
     * a clean OAuth consent step-up rather than reusing the prior token.
     */
    async startConnect(section: Section, writeScopes = false, _connectionId?: string | null) {
      const scopes = writeScopes
        ? [...FAVCRM_HELPDESK_SCOPES]
        : [...FAVCRM_HELPDESK_READ_SCOPES];
      return await call(
        "mcp.connect",
        {
          endpoint_url: FAVCRM_PUBLIC_MCP_ENDPOINT,
          name: FAVCRM_CONNECTION_NAME,
          required_scopes: scopes,
          section,
        },
        { keepAliveOnForbidden: true },
      );
    },

    async listTickets(
      conn: ConnectionTarget,
      params: {
        status?: TicketStatus;
        priority?: TicketPriority;
        category?: TicketCategory;
        accountId?: string;
        search?: string;
        limit?: number;
      } = {},
    ): Promise<{ items: SupportTicket[]; total: number }> {
      const unwrapped = await runRead(conn, "list_tickets", {
        ...(params.status ? { status: params.status } : {}),
        ...(params.priority ? { priority: params.priority } : {}),
        ...(params.category ? { category: params.category } : {}),
        ...(params.accountId ? { accountId: params.accountId } : {}),
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        limit: params.limit ?? 50,
      });
      const items = extractArray(unwrapped, "tickets", "items", "rows")
        .map(mapTicket)
        .filter((t): t is SupportTicket => t !== null);
      const rootObj = extractObject(unwrapped);
      return { items, total: asNumber(rootObj.total ?? unwrapped.total, items.length) };
    },

    async getTicketStats(conn: ConnectionTarget): Promise<TicketStats> {
      const unwrapped = await runRead(conn, "get_ticket_stats", {});
      const data = extractObject(unwrapped);
      return {
        open: asNumber(data.open, 0),
        in_progress: asNumber(data.in_progress, 0),
        waiting_customer: asNumber(data.waiting_customer, 0),
        resolved: asNumber(data.resolved, 0),
        closed: asNumber(data.closed, 0),
      };
    },

    async createTicket(
      conn: ConnectionTarget,
      input: CreateTicketInput,
    ): Promise<WriteOutcome<SupportTicket | { id: string }>> {
      const unwrapped = await runWrite(
        conn,
        "create_ticket",
        {
          subject: input.subject.trim(),
          ...(input.description?.trim() ? { description: input.description.trim() } : {}),
          ...(input.category ? { category: input.category } : {}),
          ...(input.priority ? { priority: input.priority } : {}),
          ...(input.source ? { source: input.source } : {}),
          ...(input.accountId?.trim() ? { accountId: input.accountId.trim() } : {}),
          ...(input.contactName?.trim() ? { contactName: input.contactName.trim() } : {}),
          ...(input.contactEmail?.trim() ? { contactEmail: input.contactEmail.trim() } : {}),
          ...(input.contactPhone?.trim() ? { contactPhone: input.contactPhone.trim() } : {}),
        },
        "hlp-ticket-create",
      );
      return toOutcome(
        unwrapped,
        (data) => mapTicket(data) ?? { id: asString(data.id ?? data.ticketId, "") },
      );
    },

    async updateTicketStatus(
      conn: ConnectionTarget,
      ticketId: string,
      status: TicketStatus,
    ): Promise<WriteOutcome<{ ticketId: string; status: TicketStatus }>> {
      const unwrapped = await runWrite(
        conn,
        "update_ticket_status",
        { ticketId, status },
        "hlp-ticket-status",
      );
      return toOutcome(unwrapped, (data) => ({
        ticketId: asString(data.ticketId ?? ticketId, ticketId),
        status: normalizeTicketStatus(data.status ?? status),
      }));
    },

    async listTicketNotes(
      conn: ConnectionTarget,
      ticketId: string,
      limit = 20,
    ): Promise<TicketNote[]> {
      const unwrapped = await runRead(conn, "list_notes", {
        entityType: "ticket",
        entityId: ticketId,
        limit,
      });
      return extractArray(unwrapped, "notes", "items", "rows")
        .map(mapNote)
        .filter((n): n is TicketNote => n !== null);
    },

    async createTicketNote(
      conn: ConnectionTarget,
      ticketId: string,
      body: string,
      isPinned = false,
    ): Promise<WriteOutcome<TicketNote | { id: string }>> {
      const unwrapped = await runWrite(
        conn,
        "create_note",
        {
          entityType: "ticket",
          entityId: ticketId,
          body: body.trim(),
          isPinned,
        },
        "hlp-note-create",
      );
      return toOutcome(
        unwrapped,
        (data) => mapNote(data) ?? { id: asString(data.id ?? data.noteId, "") },
      );
    },

    async listConversations(
      conn: ConnectionTarget,
      params: { channel?: string; status?: "active" | "archived" | "closed"; limit?: number } = {},
    ): Promise<{ items: InboxConversation[]; total: number }> {
      const unwrapped = await runRead(conn, "list_conversations", {
        ...(params.channel ? { channel: params.channel } : {}),
        ...(params.status ? { status: params.status } : {}),
        limit: params.limit ?? 25,
      });
      const items = extractArray(unwrapped, "conversations", "items", "rows")
        .map(mapConversation)
        .filter((c): c is InboxConversation => c !== null);
      const rootObj = extractObject(unwrapped);
      return { items, total: asNumber(rootObj.total ?? unwrapped.total, items.length) };
    },

    async getConversationMessages(
      conn: ConnectionTarget,
      conversationId: string,
      limit = 25,
    ): Promise<ConversationMessage[]> {
      const unwrapped = await runRead(conn, "get_conversation_messages", {
        conversationId,
        limit,
      });
      return extractArray(unwrapped, "messages", "items", "rows")
        .map(mapMessage)
        .filter((m): m is ConversationMessage => m !== null);
    },

    async listContacts(
      conn: ConnectionTarget,
      params: { search?: string; limit?: number } = {},
    ): Promise<SupportContact[]> {
      const unwrapped = await runRead(conn, "list_contacts", {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        limit: params.limit ?? 50,
      });
      return extractArray(unwrapped, "contacts", "items", "rows")
        .map(mapContact)
        .filter((c): c is SupportContact => c !== null);
    },
  };
}
