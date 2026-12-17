import {
  Button,
  Detail,
  DrawerShell,
  ErrorNotice,
  Field,
  Notice,
  Select,
} from "@cadence/screen-ui";
import { useEffect, useState, type FormEvent } from "react";
import { useUnsavedEdits } from "../../bridge/leave";
import {
  createFavcrmMcpAdapter,
  type ConnectionTarget,
} from "../../domain/favcrm-mcp-adapter";
import type {
  ConversationMessage,
  InboxConversation,
  SupportContact,
  SupportTicket,
  TicketCategory,
  TicketNote,
  TicketPriority,
  TicketSource,
  TicketStatus,
  WriteOutcome,
} from "../../domain/types";
import { useLocale } from "./locale";
import {
  ChannelPill,
  formatShortDate,
  StatusPill,
  TicketCategoryPill,
  TicketPriorityPill,
  TicketStatusPill,
} from "./uiParts";

type Adapter = ReturnType<typeof createFavcrmMcpAdapter>;

const ALL_STATUSES: readonly TicketStatus[] = [
  "open",
  "in_progress",
  "waiting_customer",
  "resolved",
  "closed",
];

export function TicketDetailDrawer({
  adapter,
  connection,
  ticket,
  canUpdateStatus,
  canReadNotes,
  canWriteNotes,
  onClose,
  onStatusChanged,
  onOutcomeNotice,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  ticket: SupportTicket;
  canUpdateStatus: boolean;
  canReadNotes: boolean;
  canWriteNotes: boolean;
  onClose: () => void;
  onStatusChanged: (outcome: WriteOutcome<unknown>, nextStatus: TicketStatus) => Promise<void>;
  onOutcomeNotice: (outcome: WriteOutcome<unknown>, fallback: string) => void;
}) {
  const { t } = useLocale();
  const [notes, setNotes] = useState<TicketNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [notePinned, setNotePinned] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const loadNotes = () => {
    if (!canReadNotes) return Promise.resolve();
    setLoadingNotes(true);
    return adapter
      .listTicketNotes(connection, ticket.id)
      .then((res) => setNotes(res))
      .catch((e) => setErr(e instanceof Error ? e.message : "Failed to load ticket notes."))
      .finally(() => setLoadingNotes(false));
  };

  useEffect(() => {
    if (!canReadNotes) return;
    let active = true;
    setLoadingNotes(true);
    setErr(null);
    adapter
      .listTicketNotes(connection, ticket.id)
      .then((res) => {
        if (active) setNotes(res);
      })
      .catch((e) => {
        if (active) setErr(e instanceof Error ? e.message : "Failed to load ticket notes.");
      })
      .finally(() => {
        if (active) setLoadingNotes(false);
      });
    return () => {
      active = false;
    };
  }, [adapter, connection.id, ticket.id, canReadNotes]);

  const handleTransition = async (next: TicketStatus) => {
    if (statusBusy || next === ticket.status) return;
    setStatusBusy(true);
    setErr(null);
    try {
      const outcome = await adapter.updateTicketStatus(connection, ticket.id, next);
      await onStatusChanged(outcome, next);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to update ticket status.");
    } finally {
      setStatusBusy(false);
    }
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (noteBusy) return;
    if (!noteBody.trim()) {
      setErr(t.noteRequiredError);
      return;
    }
    setNoteBusy(true);
    setErr(null);
    try {
      const outcome = await adapter.createTicketNote(connection, ticket.id, noteBody, notePinned);
      onOutcomeNotice(outcome, t.noteAddedMsg);
      setNoteBody("");
      setNotePinned(false);
      if (!outcome.pendingApproval) await loadNotes();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to save note.");
    } finally {
      setNoteBusy(false);
    }
  };

  const statusLabel = (s: TicketStatus) =>
    s === "open"
      ? t.statusOpen
      : s === "in_progress"
        ? t.statusInProgress
        : s === "waiting_customer"
          ? t.statusWaiting
          : s === "resolved"
            ? t.statusResolved
            : t.statusClosed;

  return (
    <DrawerShell
      kind="helpdesk-ticket"
      label={ticket.subject}
      title={`${ticket.ticketNumber ? `#${ticket.ticketNumber} · ` : ""}${ticket.subject}`}
      subtitle={`${ticket.contactName ?? ticket.accountName ?? ticket.id} · ${formatShortDate(ticket.createdAt)}`}
      pills={
        <>
          <TicketStatusPill status={ticket.status} />
          <TicketPriorityPill priority={ticket.priority} />
          <TicketCategoryPill category={ticket.category} />
        </>
      }
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.closeBtn}
        </Button>
      }
      tabs={[
        {
          id: "detail",
          label: t.ticketDetailTitle,
          panel: (
            <div className="hlp-form-stack">
              {err && <ErrorNotice>{err}</ErrorNotice>}
              <Detail
                label={ticket.subject}
                items={[
                  { key: "id", term: "ID", value: <span className="hlp-mono">{ticket.id}</span> },
                  {
                    key: "customer",
                    term: t.colCustomer,
                    value: ticket.contactName ?? ticket.accountName ?? "—",
                  },
                  {
                    key: "email",
                    term: t.colEmail,
                    value: ticket.contactEmail ?? "—",
                  },
                  {
                    key: "phone",
                    term: t.colPhone,
                    value: ticket.contactPhone ?? "—",
                  },
                  {
                    key: "source",
                    term: t.ticketSourceLabel,
                    value: ticket.source,
                  },
                  {
                    key: "assignee",
                    term: t.ticketAssigneeLabel,
                    value: ticket.assigneeName ?? t.ticketUnassigned,
                  },
                  {
                    key: "updated",
                    term: t.colUpdated,
                    value: formatShortDate(ticket.updatedAt ?? ticket.createdAt),
                  },
                ]}
              />

              {ticket.description && (
                <div className="hlp-panel-box">
                  <h4>{t.ticketDescriptionHeading}</h4>
                  <p className="hlp-note-muted" style={{ color: "var(--color-ink-200)" }}>
                    {ticket.description}
                  </p>
                </div>
              )}

              {canUpdateStatus && (
                <div className="hlp-panel-box">
                  <h4>{t.ticketTransitionsHeading}</h4>
                  <div className="hlp-action-bar">
                    {ALL_STATUSES.map((st) => (
                      <Button
                        key={st}
                        variant={st === ticket.status ? "primary" : "secondary"}
                        size="sm"
                        disabled={statusBusy || st === ticket.status}
                        onClick={() => void handleTransition(st)}
                      >
                        {statusLabel(st)}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ),
        },
        {
          id: "notes",
          label: `${t.ticketNotesTab} (${loadingNotes ? "..." : notes.length})`,
          panel: (
            <div className="hlp-form-stack">
              {err && <ErrorNotice>{err}</ErrorNotice>}
              <Notice>{t.ticketNotesNotice}</Notice>
              {!canReadNotes ? (
                <p className="hlp-note-muted">{t.partialScopeContactsBody}</p>
              ) : notes.length === 0 ? (
                <p className="hlp-note-muted">{t.ticketNoNotes}</p>
              ) : (
                notes.map((n) => (
                  <div key={n.id} className="hlp-thread-card">
                    <div className="hlp-row-between">
                      <span className="hlp-mono-muted">{formatShortDate(n.createdAt)}</span>
                      {n.isPinned && <StatusPill tone="info" label="Pinned" />}
                    </div>
                    <span style={{ color: "var(--color-ink-100)", fontSize: "var(--text-body)" }}>
                      {n.body}
                    </span>
                  </div>
                ))
              )}

              {canWriteNotes && (
                <form noValidate className="hlp-panel-box" onSubmit={handleAddNote}>
                  <Field label={t.noteBodyLabel} required>
                    {(c) => (
                      <textarea
                        {...c}
                        className="field"
                        rows={3}
                        value={noteBody}
                        onChange={(e) => setNoteBody(e.target.value)}
                      />
                    )}
                  </Field>
                  <label className="hlp-checkbox-row">
                    <input
                      type="checkbox"
                      checked={notePinned}
                      onChange={(e) => setNotePinned(e.target.checked)}
                    />
                    <span>{t.notePinnedLabel}</span>
                  </label>
                  <div>
                    <Button variant="primary" size="sm" type="submit" disabled={noteBusy}>
                      {noteBusy ? t.savingBtn : t.addNoteBtn}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          ),
        },
      ]}
    />
  );
}

export interface TicketPrefill {
  subject?: string;
  description?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
  source?: TicketSource;
  accountId?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export function TicketCreateDrawer({
  adapter,
  connection,
  contacts,
  prefill,
  onClose,
  onSaved,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  contacts: SupportContact[];
  prefill: TicketPrefill | null;
  onClose: () => void;
  onSaved: (outcome: WriteOutcome<unknown>) => Promise<void>;
}) {
  const { t } = useLocale();
  const initialFields = {
    subject: prefill?.subject ?? "",
    description: prefill?.description ?? "",
    category: (prefill?.category ?? "general") as TicketCategory,
    priority: (prefill?.priority ?? "medium") as TicketPriority,
    source: (prefill?.source ?? "portal") as TicketSource,
    accountId: prefill?.accountId ?? "",
    contactName: prefill?.contactName ?? "",
    contactEmail: prefill?.contactEmail ?? "",
    contactPhone: prefill?.contactPhone ?? "",
  };
  const [fields, setFields] = useState(initialFields);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useUnsavedEdits(initialFields, fields);

  const handleSelectAccount = (acctId: string) => {
    const match = contacts.find((c) => c.accountId === acctId);
    setFields((prev) => ({
      ...prev,
      accountId: acctId,
      ...(match
        ? {
            contactName: match.name,
            contactEmail: match.email ?? "",
            contactPhone: match.phone ?? "",
          }
        : {}),
    }));
  };

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    if (!fields.subject.trim()) {
      setErr(t.subjectRequiredError);
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const outcome = await adapter.createTicket(connection, {
        subject: fields.subject.trim(),
        ...(fields.description.trim() ? { description: fields.description.trim() } : {}),
        category: fields.category,
        priority: fields.priority,
        source: fields.source,
        ...(fields.accountId ? { accountId: fields.accountId } : {}),
        ...(fields.contactName.trim() ? { contactName: fields.contactName.trim() } : {}),
        ...(fields.contactEmail.trim() ? { contactEmail: fields.contactEmail.trim() } : {}),
        ...(fields.contactPhone.trim() ? { contactPhone: fields.contactPhone.trim() } : {}),
      });
      await onSaved(outcome);
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to create support ticket.");
    } finally {
      setBusy(false);
    }
  };

  const accountOptions = [
    { value: "", label: t.ticketNoAccount },
    ...contacts
      .filter((c) => Boolean(c.accountId))
      .map((c) => ({ value: c.accountId!, label: `${c.name} (${c.accountId})` })),
  ];

  return (
    <DrawerShell
      kind="helpdesk-ticket-create"
      label={t.ticketCreateTitle}
      title={t.ticketCreateTitle}
      onClose={onClose}
      tabs={[
        {
          id: "form",
          label: t.ticketCreateTitle,
          panel: (
            <form noValidate className="hlp-form-stack" onSubmit={handleSubmit}>
              {err && <ErrorNotice>{err}</ErrorNotice>}
              <Field label={t.ticketSubjectLabel} required>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.subject}
                    onChange={(e) => setFields((f) => ({ ...f, subject: e.target.value }))}
                  />
                )}
              </Field>
              <Field label={t.ticketDescriptionLabel}>
                {(c) => (
                  <textarea
                    {...c}
                    className="field"
                    rows={4}
                    value={fields.description}
                    onChange={(e) => setFields((f) => ({ ...f, description: e.target.value }))}
                  />
                )}
              </Field>
              <div className="hlp-grid-2">
                <Field label={t.ticketPriorityLabel}>
                  {(c) => (
                    <Select
                      {...c}
                      full
                      value={fields.priority}
                      onChange={(val) =>
                        setFields((f) => ({ ...f, priority: val as TicketPriority }))
                      }
                      options={[
                        { value: "critical", label: t.priorityCritical },
                        { value: "high", label: t.priorityHigh },
                        { value: "medium", label: t.priorityMedium },
                        { value: "low", label: t.priorityLow },
                      ]}
                    />
                  )}
                </Field>
                <Field label={t.ticketCategoryLabel}>
                  {(c) => (
                    <Select
                      {...c}
                      full
                      value={fields.category}
                      onChange={(val) =>
                        setFields((f) => ({ ...f, category: val as TicketCategory }))
                      }
                      options={[
                        { value: "general", label: t.catGeneral },
                        { value: "billing", label: t.catBilling },
                        { value: "account", label: t.catAccount },
                        { value: "bug", label: t.catBug },
                        { value: "feature_request", label: t.catFeature },
                        { value: "other", label: t.catOther },
                      ]}
                    />
                  )}
                </Field>
              </div>
              <div className="hlp-grid-2">
                <Field label={t.ticketSourceInputLabel}>
                  {(c) => (
                    <Select
                      {...c}
                      full
                      value={fields.source}
                      onChange={(val) => setFields((f) => ({ ...f, source: val as TicketSource }))}
                      options={[
                        { value: "portal", label: "portal" },
                        { value: "email", label: "email" },
                        { value: "phone", label: "phone" },
                        { value: "walk_in", label: "walk_in" },
                        { value: "mobile_app", label: "mobile_app" },
                        { value: "api", label: "api" },
                      ]}
                    />
                  )}
                </Field>
                <Field label={t.ticketAccountLabel}>
                  {(c) => (
                    <Select
                      {...c}
                      full
                      value={fields.accountId}
                      onChange={handleSelectAccount}
                      options={accountOptions}
                    />
                  )}
                </Field>
              </div>
              <div className="hlp-grid-2">
                <Field label={t.ticketContactNameLabel}>
                  {(c) => (
                    <input
                      {...c}
                      className="field"
                      value={fields.contactName}
                      onChange={(e) => setFields((f) => ({ ...f, contactName: e.target.value }))}
                    />
                  )}
                </Field>
                <Field label={t.ticketContactEmailLabel}>
                  {(c) => (
                    <input
                      {...c}
                      className="field"
                      value={fields.contactEmail}
                      onChange={(e) => setFields((f) => ({ ...f, contactEmail: e.target.value }))}
                    />
                  )}
                </Field>
              </div>
              <Field label={t.ticketContactPhoneLabel}>
                {(c) => (
                  <input
                    {...c}
                    className="field"
                    value={fields.contactPhone}
                    onChange={(e) => setFields((f) => ({ ...f, contactPhone: e.target.value }))}
                  />
                )}
              </Field>
            </form>
          ),
        },
      ]}
      secondary={
        <Button variant="secondary" size="sm" type="button" onClick={onClose}>
          {t.cancelBtn}
        </Button>
      }
      primary={
        <Button
          variant="primary"
          size="sm"
          type="button"
          disabled={busy}
          onClick={() => void handleSubmit()}
        >
          {busy ? t.savingBtn : t.saveBtn}
        </Button>
      }
    />
  );
}

export function ConversationDetailDrawer({
  adapter,
  connection,
  conversation,
  canCreateTicket,
  onClose,
  onEscalate,
}: {
  adapter: Adapter;
  connection: ConnectionTarget;
  conversation: InboxConversation;
  canCreateTicket: boolean;
  onClose: () => void;
  onEscalate: (prefill: TicketPrefill) => void;
}) {
  const { t } = useLocale();
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErr(null);
    adapter
      .getConversationMessages(connection, conversation.id)
      .then((res) => {
        if (active) setMessages(res);
      })
      .catch((e) => {
        if (active) setErr(e instanceof Error ? e.message : "Failed to load conversation messages.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adapter, connection.id, conversation.id]);

  const handleEscalateClick = () => {
    const snippet = messages
      .slice(-4)
      .map((m) => `[${m.senderName ?? m.senderType}] ${m.body}`)
      .join("\n");
    onEscalate({
      subject: `Follow-up (${conversation.channel.toUpperCase()}): ${conversation.contactName ?? conversation.id}`,
      description: snippet || conversation.lastMessagePreview || "",
      source: conversation.channel === "email" ? "email" : "portal",
      category: "general",
      priority: conversation.unreadCount > 0 ? "high" : "medium",
      accountId: conversation.accountId ?? undefined,
      contactName: conversation.contactName ?? undefined,
      contactEmail: conversation.contactEmail ?? undefined,
      contactPhone: conversation.contactPhone ?? undefined,
    });
  };

  return (
    <DrawerShell
      kind="helpdesk-conversation"
      label={conversation.contactName ?? conversation.id}
      title={conversation.contactName ?? conversation.accountName ?? conversation.id}
      subtitle={`${conversation.id} · ${conversation.contactEmail ?? conversation.contactPhone ?? ""}`}
      pills={
        <>
          <ChannelPill channel={conversation.channel} />
          <StatusPill tone="neutral" label={conversation.status} />
        </>
      }
      onClose={onClose}
      secondary={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t.closeBtn}
        </Button>
      }
      primary={
        canCreateTicket ? (
          <Button variant="primary" size="sm" onClick={handleEscalateClick}>
            {t.conversationEscalateBtn}
          </Button>
        ) : undefined
      }
      tabs={[
        {
          id: "messages",
          label: t.conversationDetailTitle,
          panel: (
            <div className="hlp-form-stack">
              {err && <ErrorNotice>{err}</ErrorNotice>}
              {loading ? (
                <p className="hlp-note-muted">Loading...</p>
              ) : messages.length === 0 ? (
                <p className="hlp-note-muted">{t.conversationNoMessages}</p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="hlp-thread-card">
                    <div className="hlp-row-between">
                      <StatusPill
                        tone={m.direction === "inbound" ? "warn" : "info"}
                        label={`${m.senderName ?? m.senderType} (${m.direction})`}
                      />
                      <span className="hlp-mono-muted">{formatShortDate(m.createdAt)}</span>
                    </div>
                    <span style={{ color: "var(--color-ink-100)", fontSize: "var(--text-body)" }}>
                      {m.body}
                    </span>
                  </div>
                ))
              )}
            </div>
          ),
        },
      ]}
    />
  );
}
