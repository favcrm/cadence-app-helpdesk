import type {
  ConversationMessage,
  InboxConversation,
  McpConnectionSummary,
  SupportContact,
  SupportTicket,
  TicketNote,
  TicketStats,
} from "./types";

export const SYNTHETIC_CONNECTION_FULL: McpConnectionSummary = {
  id: "conn_mcp_favcrm_synth",
  name: "FavCRM (Synthetic Demo)",
  endpoint_url: "https://api.favcrm.io/mcp/oauth",
  status: "active",
  oauth_scopes: [
    "crm:read",
    "crm:write",
    "contacts:read",
    "contacts:write",
    "conversations:read",
  ],
  revision: 8,
};

export const SYNTHETIC_CONNECTION_READ_ONLY: McpConnectionSummary = {
  ...SYNTHETIC_CONNECTION_FULL,
  oauth_scopes: ["crm:read", "contacts:read", "conversations:read"],
};

export const SYNTHETIC_CONNECTION_TICKETS_ONLY: McpConnectionSummary = {
  ...SYNTHETIC_CONNECTION_FULL,
  oauth_scopes: ["crm:read", "crm:write"],
};

export const SYNTHETIC_CONTACTS: SupportContact[] = [
  {
    id: "ct-demo-101",
    accountId: "acct-demo-101",
    name: "Iris Ho (Demo)",
    email: "iris.ho@example.com",
    phone: "+852 9000 0101",
    role: "VIP Member",
    isPrimary: true,
    updatedAt: "2026-12-14T08:00:00Z",
  },
  {
    id: "ct-demo-102",
    accountId: "acct-demo-102",
    name: "Jason Leung (Demo)",
    email: "jason.leung@example.com",
    phone: "+852 9000 0102",
    role: "Buyer",
    isPrimary: true,
    updatedAt: "2026-12-12T10:15:00Z",
  },
  {
    id: "ct-demo-201",
    accountId: "acct-demo-201",
    name: "May Tang (Demo)",
    email: "may.tang@example.com",
    phone: "+852 9000 0201",
    role: "Studio Client",
    isPrimary: true,
    updatedAt: "2026-12-15T04:30:00Z",
  },
];

export const SYNTHETIC_TICKETS: SupportTicket[] = [
  {
    id: "tkt-1042",
    ticketNumber: 1042,
    subject: "Duplicate invoice PDF link timed out",
    description:
      "Customer clicked the resend invoice button twice and received an expired download link.",
    category: "billing",
    priority: "high",
    status: "open",
    source: "email",
    accountId: "acct-demo-101",
    accountName: "Iris Ho (Demo)",
    assignedTo: null,
    assigneeName: null,
    contactName: "Iris Ho (Demo)",
    contactEmail: "iris.ho@example.com",
    contactPhone: "+852 9000 0101",
    unreadCount: 2,
    needsFollowUp: true,
    followUpAt: "2026-12-17T12:00:00Z",
    createdAt: "2026-12-15T09:15:00Z",
    updatedAt: "2026-12-16T04:20:00Z",
  },
  {
    id: "tkt-1041",
    ticketNumber: 1041,
    subject: "Gold tier renewal perks not synced in portal",
    description: "Renewed annual membership yesterday; member pass still shows Silver benefits.",
    category: "account",
    priority: "critical",
    status: "in_progress",
    source: "portal",
    accountId: "acct-demo-102",
    accountName: "Jason Leung (Demo)",
    assignedTo: "usr-ops-1",
    assigneeName: "Alex Lam",
    contactName: "Jason Leung (Demo)",
    contactEmail: "jason.leung@example.com",
    contactPhone: "+852 9000 0102",
    unreadCount: 1,
    needsFollowUp: true,
    followUpAt: "2026-12-17T15:00:00Z",
    createdAt: "2026-12-14T11:30:00Z",
    updatedAt: "2026-12-15T18:00:00Z",
  },
  {
    id: "tkt-1039",
    ticketNumber: 1039,
    subject: "Awaiting confirmation on workshop reschedule slot",
    description: "Sent Saturday 2pm availability options over email.",
    category: "general",
    priority: "medium",
    status: "waiting_customer",
    source: "email",
    accountId: "acct-demo-201",
    accountName: "May Tang (Demo)",
    assignedTo: "usr-ops-1",
    assigneeName: "Alex Lam",
    contactName: "May Tang (Demo)",
    contactEmail: "may.tang@example.com",
    contactPhone: "+852 9000 0201",
    unreadCount: 0,
    needsFollowUp: false,
    followUpAt: null,
    createdAt: "2026-12-12T07:00:00Z",
    updatedAt: "2026-12-13T10:15:00Z",
  },
  {
    id: "tkt-1036",
    ticketNumber: 1036,
    subject: "Receipt tax ID formatting correction",
    description: "Updated billing profile and re-issued official PDF receipt.",
    category: "billing",
    priority: "low",
    status: "resolved",
    source: "phone",
    accountId: "acct-demo-101",
    accountName: "Iris Ho (Demo)",
    assignedTo: "usr-ops-2",
    assigneeName: "Siu Ming",
    contactName: "Iris Ho (Demo)",
    contactEmail: "iris.ho@example.com",
    contactPhone: "+852 9000 0101",
    unreadCount: 0,
    needsFollowUp: false,
    followUpAt: null,
    createdAt: "2026-12-08T05:00:00Z",
    updatedAt: "2026-12-09T09:40:00Z",
  },
];

export const SYNTHETIC_TICKET_NOTES: Record<string, TicketNote[]> = {
  "tkt-1042": [
    {
      id: "note-1042-1",
      entityType: "ticket",
      entityId: "tkt-1042",
      body: "Confirmed invoice #INV-2026-088 is paid; regenerating signed download link.",
      isPinned: true,
      authorId: "usr-ops-1",
      createdAt: "2026-12-16T04:22:00Z",
    },
  ],
  "tkt-1041": [
    {
      id: "note-1041-1",
      entityType: "ticket",
      entityId: "tkt-1041",
      body: "Loyalty sync job ran; checking wallet cache invalidation.",
      isPinned: false,
      authorId: "usr-ops-1",
      createdAt: "2026-12-15T18:10:00Z",
    },
  ],
};

export const SYNTHETIC_CONVERSATIONS: InboxConversation[] = [
  {
    id: "conv-wa-301",
    channel: "whatsapp",
    status: "active",
    contactId: "ct-demo-101",
    contactName: "Iris Ho (Demo)",
    contactEmail: "iris.ho@example.com",
    contactPhone: "+852 9000 0101",
    accountId: "acct-demo-101",
    accountName: "Iris Ho (Demo)",
    unreadCount: 1,
    lastMessagePreview: "Hi! My VIP20 voucher showed as already used during checkout.",
    lastMessageAt: "2026-12-16T10:15:00Z",
    assignedToId: null,
    createdAt: "2026-12-16T10:10:00Z",
  },
  {
    id: "conv-email-302",
    channel: "email",
    status: "active",
    contactId: "ct-demo-201",
    contactName: "May Tang (Demo)",
    contactEmail: "may.tang@example.com",
    contactPhone: "+852 9000 0201",
    accountId: "acct-demo-201",
    accountName: "May Tang (Demo)",
    unreadCount: 0,
    lastMessagePreview: "Could we move Friday's studio tasting reservation to 4pm?",
    lastMessageAt: "2026-12-15T16:45:00Z",
    assignedToId: "usr-ops-1",
    createdAt: "2026-12-15T16:40:00Z",
  },
];

export const SYNTHETIC_CONVERSATION_MESSAGES: Record<string, ConversationMessage[]> = {
  "conv-wa-301": [
    {
      id: "msg-301-1",
      direction: "inbound",
      senderType: "customer",
      senderName: "Iris Ho (Demo)",
      body: "Hi! I tried applying voucher code VIP20 on the flagship bundle order, but checkout said already redeemed.",
      createdAt: "2026-12-16T10:14:00Z",
    },
    {
      id: "msg-301-2",
      direction: "outbound",
      senderType: "agent",
      senderName: "Alex Lam",
      body: "Checking your order and voucher redemption log right now.",
      createdAt: "2026-12-16T10:15:00Z",
    },
  ],
  "conv-email-302": [
    {
      id: "msg-302-1",
      direction: "inbound",
      senderType: "customer",
      senderName: "May Tang (Demo)",
      body: "Could we move Friday's studio tasting reservation to 4pm for 4 guests?",
      createdAt: "2026-12-15T16:45:00Z",
    },
  ],
};

export interface SandboxCallResult {
  is_error?: boolean;
  structured_content?: Record<string, unknown>;
  content: Array<{ type: "text"; text: string }>;
}

export function createSyntheticHelpdeskAdapter(
  options: { readOnlyScope?: boolean; moduleDisabled?: boolean; requireApproval?: boolean } = {},
) {
  const tickets = structuredClone(SYNTHETIC_TICKETS);
  const notesMap = structuredClone(SYNTHETIC_TICKET_NOTES);
  const conversations = structuredClone(SYNTHETIC_CONVERSATIONS);
  const messagesMap = structuredClone(SYNTHETIC_CONVERSATION_MESSAGES);
  const contacts = structuredClone(SYNTHETIC_CONTACTS);

  const readOnlyScope = options.readOnlyScope === true;
  const moduleDisabled = options.moduleDisabled === true;
  const requireApproval = options.requireApproval === true;
  let seq = 1050;

  const ok = (payload: Record<string, unknown>): SandboxCallResult => ({
    structured_content: payload,
    content: [{ type: "text", text: JSON.stringify(payload) }],
  });
  const fail = (message: string): SandboxCallResult => ({
    is_error: true,
    content: [{ type: "text", text: message }],
  });

  const computeStats = (): TicketStats => {
    const stats: TicketStats = {
      open: 0,
      in_progress: 0,
      waiting_customer: 0,
      resolved: 0,
      closed: 0,
    };
    for (const t of tickets) {
      stats[t.status] += 1;
    }
    return stats;
  };

  return {
    callTool(toolName: string, args: Record<string, unknown> = {}): SandboxCallResult {
      if (moduleDisabled) {
        return fail("Support / CRM module is disabled for this workspace (MODULE_DISABLED).");
      }

      if (toolName === "list_tickets") {
        let filtered = [...tickets];
        if (typeof args.status === "string" && args.status) {
          filtered = filtered.filter((t) => t.status === args.status);
        }
        if (typeof args.priority === "string" && args.priority) {
          filtered = filtered.filter((t) => t.priority === args.priority);
        }
        if (typeof args.category === "string" && args.category) {
          filtered = filtered.filter((t) => t.category === args.category);
        }
        if (typeof args.accountId === "string" && args.accountId) {
          filtered = filtered.filter((t) => t.accountId === args.accountId);
        }
        if (typeof args.search === "string" && args.search.trim()) {
          const q = args.search.trim().toLowerCase();
          filtered = filtered.filter((t) => t.subject.toLowerCase().includes(q));
        }
        const limit = typeof args.limit === "number" ? args.limit : 20;
        return ok({ items: filtered.slice(0, limit), total: filtered.length });
      }

      if (toolName === "get_ticket_stats") {
        return ok({ ...computeStats() });
      }

      if (toolName === "list_notes") {
        const entityId = String(args.entityId ?? "");
        return ok({ items: [...(notesMap[entityId] ?? [])] });
      }

      if (toolName === "list_conversations") {
        let filtered = [...conversations];
        if (typeof args.channel === "string" && args.channel) {
          filtered = filtered.filter((c) => c.channel === args.channel);
        }
        if (typeof args.status === "string" && args.status) {
          filtered = filtered.filter((c) => c.status === args.status);
        }
        const limit = typeof args.limit === "number" ? args.limit : 20;
        return ok({ items: filtered.slice(0, limit), total: filtered.length });
      }

      if (toolName === "get_conversation_messages") {
        const convId = String(args.conversationId ?? "");
        return ok({ items: [...(messagesMap[convId] ?? [])] });
      }

      if (toolName === "list_contacts") {
        let filtered = [...contacts];
        if (typeof args.search === "string" && args.search.trim()) {
          const q = args.search.trim().toLowerCase();
          filtered = filtered.filter(
            (c) =>
              c.name.toLowerCase().includes(q) ||
              (c.email ?? "").toLowerCase().includes(q) ||
              (c.phone ?? "").toLowerCase().includes(q),
          );
        }
        return ok({ items: filtered, total: filtered.length });
      }

      if (readOnlyScope) {
        return fail("403 Forbidden: crm:write / contacts:write OAuth scope is required.");
      }

      if (requireApproval) {
        return ok({
          status: "pending_approval",
          approvalId: `apr-hlp-${++seq}`,
          message: "Submitted support action to owner approval queue.",
        });
      }

      if (toolName === "create_ticket") {
        const num = ++seq;
        const contactMatch = contacts.find((c) => c.accountId === args.accountId);
        const created: SupportTicket = {
          id: `tkt-${num}`,
          ticketNumber: num,
          subject: String(args.subject ?? "Support Request").trim(),
          description: typeof args.description === "string" ? args.description : null,
          category: (args.category as SupportTicket["category"]) ?? "general",
          priority: (args.priority as SupportTicket["priority"]) ?? "medium",
          status: "open",
          source: (args.source as SupportTicket["source"]) ?? "portal",
          accountId: typeof args.accountId === "string" ? args.accountId : null,
          accountName: contactMatch?.name ?? (typeof args.contactName === "string" ? args.contactName : null),
          assignedTo: null,
          assigneeName: null,
          contactName: typeof args.contactName === "string" ? args.contactName : contactMatch?.name ?? null,
          contactEmail: typeof args.contactEmail === "string" ? args.contactEmail : contactMatch?.email ?? null,
          contactPhone: typeof args.contactPhone === "string" ? args.contactPhone : contactMatch?.phone ?? null,
          unreadCount: 0,
          needsFollowUp: true,
          followUpAt: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        tickets.unshift(created);
        return ok({ ...created });
      }

      if (toolName === "update_ticket_status") {
        const t = tickets.find((item) => item.id === args.ticketId);
        if (!t) return fail("Ticket not found");
        t.status = (args.status as SupportTicket["status"]) ?? t.status;
        t.updatedAt = new Date().toISOString();
        return ok({ ticketId: t.id, status: t.status });
      }

      if (toolName === "create_note") {
        const entityId = String(args.entityId ?? "");
        const list = (notesMap[entityId] ??= []);
        const note: TicketNote = {
          id: `note-${++seq}`,
          entityType: String(args.entityType ?? "ticket"),
          entityId,
          body: String(args.body ?? ""),
          isPinned: args.isPinned === true,
          authorId: "usr-ops-1",
          createdAt: new Date().toISOString(),
        };
        list.unshift(note);
        return ok({ ...note });
      }

      return fail(`Unknown tool: ${toolName}`);
    },
  };
}
