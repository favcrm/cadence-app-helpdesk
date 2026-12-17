import { describe, expect, test } from "bun:test";
import {
  createFavcrmMcpAdapter,
  FAVCRM_HELPDESK_READ_SCOPES,
  FAVCRM_HELPDESK_SCOPES,
  FAVCRM_PUBLIC_MCP_ENDPOINT,
  filterContacts,
  filterConversations,
  filterTickets,
  hasAnyReadScope,
  hasContactsReadScope,
  hasConversationsReadScope,
  hasCrmReadScope,
  hasFullWriteScopes,
  isModuleDisabledError,
  resolveFavCrmConnection,
  unwrapMcpToolResult,
} from "../../src/domain/favcrm-mcp-adapter.ts";
import {
  createSyntheticHelpdeskAdapter,
  SYNTHETIC_CONNECTION_FULL,
  SYNTHETIC_CONNECTION_READ_ONLY,
  SYNTHETIC_CONNECTION_TICKETS_ONLY,
  SYNTHETIC_CONTACTS,
  SYNTHETIC_CONVERSATIONS,
  SYNTHETIC_TICKETS,
} from "../../src/domain/fixtures.ts";

describe("Helpdesk FavCRM MCP adapter & domain helpers", () => {
  test("resolveFavCrmConnection handles unconnected, connected, read-only, partial, ambiguous, and needs_reauth", () => {
    expect(resolveFavCrmConnection([]).state).toBe("unconnected");
    expect(resolveFavCrmConnection([SYNTHETIC_CONNECTION_READ_ONLY]).state).toBe("connected");
    expect(resolveFavCrmConnection([SYNTHETIC_CONNECTION_TICKETS_ONLY]).state).toBe("connected");
    expect(
      resolveFavCrmConnection([{ ...SYNTHETIC_CONNECTION_FULL, oauth_scopes: [] }]).state,
    ).toBe("needs_reauth");
    expect(
      resolveFavCrmConnection([{ ...SYNTHETIC_CONNECTION_FULL, status: "revoked" }]).state,
    ).toBe("needs_reauth");
    expect(
      resolveFavCrmConnection([
        SYNTHETIC_CONNECTION_FULL,
        { ...SYNTHETIC_CONNECTION_READ_ONLY, id: "conn_second" },
      ]).state,
    ).toBe("ambiguous");

    expect(hasCrmReadScope(SYNTHETIC_CONNECTION_TICKETS_ONLY)).toBe(true);
    expect(hasContactsReadScope(SYNTHETIC_CONNECTION_TICKETS_ONLY)).toBe(false);
    expect(hasConversationsReadScope(SYNTHETIC_CONNECTION_TICKETS_ONLY)).toBe(false);
    expect(hasAnyReadScope(SYNTHETIC_CONNECTION_TICKETS_ONLY)).toBe(true);
    expect(hasFullWriteScopes(SYNTHETIC_CONNECTION_TICKETS_ONLY)).toBe(false);

    expect(hasFullWriteScopes(SYNTHETIC_CONNECTION_FULL)).toBe(true);
    expect(hasFullWriteScopes(SYNTHETIC_CONNECTION_READ_ONLY)).toBe(false);
  });

  test("startConnect omits connection_id when requesting read vs step-up write scopes", async () => {
    const calls = [];
    const adapter = createFavcrmMcpAdapter(async (verb, args) => {
      calls.push({ verb, args });
      return { started: true };
    });

    await adapter.startConnect("tickets", false, "conn_existing_123");
    await adapter.startConnect("conversations", true, "conn_existing_123");

    expect(calls).toHaveLength(2);
    expect(calls[0].verb).toBe("mcp.connect");
    expect(calls[0].args.endpoint_url).toBe(FAVCRM_PUBLIC_MCP_ENDPOINT);
    expect(calls[0].args.required_scopes).toEqual([...FAVCRM_HELPDESK_READ_SCOPES]);
    expect("connection_id" in calls[0].args).toBe(false);

    expect(calls[1].args.required_scopes).toEqual([...FAVCRM_HELPDESK_SCOPES]);
    expect(calls[1].args.section).toBe("conversations");
    expect("connection_id" in calls[1].args).toBe(false);
  });

  test("unwrapMcpToolResult and isModuleDisabledError handle errors and structured responses", () => {
    expect(unwrapMcpToolResult({ result: { structured_content: { open: 3 } } })).toEqual({
      open: 3,
    });
    expect(() =>
      unwrapMcpToolResult({
        result: { is_error: true, content: [{ type: "text", text: "MODULE_DISABLED" }] },
      }),
    ).toThrow("MODULE_DISABLED");

    expect(isModuleDisabledError(new Error("Support module is not enabled"))).toBe(true);
    expect(isModuleDisabledError(new Error("Network timeout"))).toBe(false);
  });

  test("adapter executes ticket queue, stats, notes, conversations, and contact tools", async () => {
    const synthetic = createSyntheticHelpdeskAdapter({ readOnlyScope: false });
    const adapter = createFavcrmMcpAdapter(async (verb, args) => {
      if (verb === "mcp.connections.list") {
        return { connections: [SYNTHETIC_CONNECTION_FULL] };
      }
      if (verb === "mcp.call" || verb === "mcp.write") {
        const inner = args.arguments;
        const result = synthetic.callTool(inner.toolName, inner.arguments);
        return { ok: !result.is_error, result };
      }
      throw new Error(`Unexpected verb: ${verb}`);
    });

    const connRes = await adapter.listConnections();
    expect(connRes.state).toBe("connected");
    const target = { id: SYNTHETIC_CONNECTION_FULL.id, revision: 8 };

    const { items: tickets, total } = await adapter.listTickets(target);
    expect(total).toBeGreaterThanOrEqual(4);
    expect(tickets.length).toBeGreaterThanOrEqual(4);

    const stats = await adapter.getTicketStats(target);
    expect(stats.open).toBeGreaterThanOrEqual(1);

    const notes = await adapter.listTicketNotes(target, "tkt-1042");
    expect(notes.length).toBeGreaterThanOrEqual(1);

    const newTicket = await adapter.createTicket(target, {
      subject: "Follow-up WhatsApp voucher redemption",
      description: "Customer reported VIP20 code already redeemed.",
      category: "billing",
      priority: "high",
      source: "portal",
      accountId: "acct-demo-101",
    });
    expect(newTicket.ok).toBe(true);
    const newTicketId = String(newTicket.data.id);
    expect(newTicketId).toBeTruthy();

    const updated = await adapter.updateTicketStatus(target, newTicketId, "in_progress");
    expect(updated.ok).toBe(true);
    expect(updated.data.status).toBe("in_progress");

    const noteRes = await adapter.createTicketNote(
      target,
      newTicketId,
      "Verified voucher redemption timestamp in order log.",
      true,
    );
    expect(noteRes.ok).toBe(true);

    const notesAfter = await adapter.listTicketNotes(target, newTicketId);
    expect(notesAfter).toHaveLength(1);
    expect(notesAfter[0].isPinned).toBe(true);

    const convs = await adapter.listConversations(target);
    expect(convs.items.length).toBeGreaterThanOrEqual(2);

    const msgs = await adapter.getConversationMessages(target, convs.items[0].id);
    expect(msgs.length).toBeGreaterThanOrEqual(1);

    const contacts = await adapter.listContacts(target);
    expect(contacts.length).toBeGreaterThanOrEqual(3);
  });

  test("synthetic adapter handles pendingApproval, readOnlyScope, and moduleDisabled", async () => {
    const approvalAdapter = createFavcrmMcpAdapter(async (verb, args) => {
      const synth = createSyntheticHelpdeskAdapter({ requireApproval: true });
      if (verb === "mcp.write") {
        const inner = args.arguments;
        return { ok: true, result: synth.callTool(inner.toolName, inner.arguments) };
      }
      throw new Error(`Unexpected verb: ${verb}`);
    });
    const queued = await approvalAdapter.createTicket(
      { id: SYNTHETIC_CONNECTION_FULL.id },
      { subject: "Needs Owner Approval" },
    );
    expect(queued.pendingApproval).toBe(true);
    expect(queued.approvalId).toBeTruthy();

    const readOnly = createSyntheticHelpdeskAdapter({ readOnlyScope: true });
    expect(readOnly.callTool("create_ticket", { subject: "Blocked" }).is_error).toBe(true);

    const disabled = createSyntheticHelpdeskAdapter({ moduleDisabled: true });
    expect(disabled.callTool("list_tickets", {}).is_error).toBe(true);
  });

  test("filters work across tickets, conversations, and contacts", () => {
    expect(filterTickets(SYNTHETIC_TICKETS, "invoice", "open", "high")).toHaveLength(1);
    expect(filterTickets(SYNTHETIC_TICKETS, "1041", "in_progress", "critical")).toHaveLength(1);
    expect(filterConversations(SYNTHETIC_CONVERSATIONS, "vip20", "whatsapp")).toHaveLength(1);
    expect(filterContacts(SYNTHETIC_CONTACTS, "iris")).toHaveLength(1);
  });
});
