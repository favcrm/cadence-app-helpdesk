import { Button, DataTable, EmptyState, Select } from "@cadence/screen-ui";
import { useState } from "react";
import {
  filterContacts,
  filterConversations,
  filterTickets,
} from "../../domain/favcrm-mcp-adapter";
import type {
  InboxConversation,
  SupportContact,
  SupportTicket,
  TicketPriority,
  TicketStats,
  TicketStatus,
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

const STATUS_CHIPS: readonly TicketStatus[] = [
  "open",
  "in_progress",
  "waiting_customer",
  "resolved",
  "closed",
];

export function TicketsView({
  tickets,
  stats,
  onSelectTicket,
}: {
  tickets: SupportTicket[];
  stats: TicketStats;
  onSelectTicket: (ticket: SupportTicket) => void;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TicketStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TicketPriority>("all");

  const filtered = filterTickets(tickets, search, statusFilter, priorityFilter);

  return (
    <div className="s-list-region">
      <div className="s-kpi-strip">
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiOpen}</span>
          <span className="s-kpi-value">{stats.open}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiInProgress}</span>
          <span className="s-kpi-value">{stats.in_progress}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiWaiting}</span>
          <span className="s-kpi-value">{stats.waiting_customer}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiResolvedClosed}</span>
          <span className="s-kpi-value">{stats.resolved + stats.closed}</span>
        </div>
      </div>

      <div className="s-toolbar">
        <div className="s-toolbar-search">
          <input
            className="field"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchTicketsPlaceholder}
            aria-label={t.searchTicketsPlaceholder}
          />
        </div>
        <div style={{ minWidth: 150 }}>
          <Select
            aria-label={t.colPriority}
            size="sm"
            full
            value={priorityFilter}
            onChange={(val) => setPriorityFilter(val as "all" | TicketPriority)}
            options={[
              { value: "all", label: t.priorityAll },
              { value: "critical", label: t.priorityCritical },
              { value: "high", label: t.priorityHigh },
              { value: "medium", label: t.priorityMedium },
              { value: "low", label: t.priorityLow },
            ]}
          />
        </div>
        <div className="s-chips">
          <button
            type="button"
            className="s-chip"
            aria-pressed={statusFilter === "all"}
            onClick={() => setStatusFilter("all")}
          >
            {t.statusAll}
          </button>
          {STATUS_CHIPS.map((st) => (
            <button
              key={st}
              type="button"
              className="s-chip"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
            >
              {st === "open"
                ? t.statusOpen
                : st === "in_progress"
                  ? t.statusInProgress
                  : st === "waiting_customer"
                    ? t.statusWaiting
                    : st === "resolved"
                      ? t.statusResolved
                      : t.statusClosed}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.emptyTicketsTitle}>{t.emptyTicketsBody}</EmptyState>
      ) : (
        <DataTable<SupportTicket>
          label={t.ticketsHeadline}
          rows={filtered}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "ticket",
              header: t.colTicket,
              cell: (row) => (
                <div className="hlp-cell-stack">
                  <button type="button" className="s-row-link" onClick={() => onSelectTicket(row)}>
                    {row.ticketNumber ? `#${row.ticketNumber} · ` : ""}
                    {row.subject}
                  </button>
                  <span className="hlp-mono-muted">
                    {row.contactName ?? row.accountName ?? row.id}
                  </span>
                </div>
              ),
            },
            {
              key: "priority",
              header: t.colPriority,
              cell: (row) => <TicketPriorityPill priority={row.priority} />,
            },
            {
              key: "category",
              header: t.colCategory,
              cell: (row) => <TicketCategoryPill category={row.category} />,
            },
            {
              key: "status",
              header: t.colStatus,
              cell: (row) => <TicketStatusPill status={row.status} />,
            },
            {
              key: "updated",
              header: t.colUpdated,
              cell: (row) => (
                <span className="hlp-mono-muted">
                  {formatShortDate(row.updatedAt ?? row.createdAt)}
                </span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}

export function ConversationsView({
  conversations,
  onSelectConversation,
}: {
  conversations: InboxConversation[];
  onSelectConversation: (conv: InboxConversation) => void;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState("all");

  const channels = [...new Set(conversations.map((c) => c.channel))];
  const filtered = filterConversations(conversations, search, channelFilter);
  const unreadTotal = conversations.filter((c) => c.unreadCount > 0).length;

  return (
    <div className="s-list-region">
      <div className="s-kpi-strip" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiTotalThreads}</span>
          <span className="s-kpi-value">{conversations.length}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiUnreadThreads}</span>
          <span className="s-kpi-value">{unreadTotal}</span>
        </div>
      </div>

      <div className="s-toolbar">
        <div className="s-toolbar-search">
          <input
            className="field"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchConversationsPlaceholder}
            aria-label={t.searchConversationsPlaceholder}
          />
        </div>
        <div className="s-chips">
          <button
            type="button"
            className="s-chip"
            aria-pressed={channelFilter === "all"}
            onClick={() => setChannelFilter("all")}
          >
            {t.allChannels}
          </button>
          {channels.map((ch) => (
            <button
              key={ch}
              type="button"
              className="s-chip"
              aria-pressed={channelFilter === ch}
              onClick={() => setChannelFilter(ch)}
            >
              {ch.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.emptyConversationsTitle}>{t.emptyConversationsBody}</EmptyState>
      ) : (
        <DataTable<InboxConversation>
          label={t.conversationsHeadline}
          rows={filtered}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "contact",
              header: t.colContact,
              cell: (row) => (
                <div className="hlp-cell-stack">
                  <button
                    type="button"
                    className="s-row-link"
                    onClick={() => onSelectConversation(row)}
                  >
                    {row.contactName ?? row.accountName ?? row.id}
                  </button>
                  <span className="hlp-mono-muted">
                    {row.contactEmail ?? row.contactPhone ?? row.id}
                  </span>
                </div>
              ),
            },
            {
              key: "channel",
              header: t.colChannel,
              cell: (row) => <ChannelPill channel={row.channel} />,
            },
            {
              key: "preview",
              header: t.colLastMessage,
              cell: (row) => (
                <span className="hlp-note-muted" style={{ color: "var(--color-ink-200)" }}>
                  {row.lastMessagePreview ?? "—"}
                </span>
              ),
            },
            {
              key: "unread",
              header: t.colUnread,
              cell: (row) =>
                row.unreadCount > 0 ? (
                  <StatusPill tone="warn" label={String(row.unreadCount)} />
                ) : (
                  <span className="hlp-mono-muted">0</span>
                ),
            },
          ]}
        />
      )}
    </div>
  );
}

export function ContactsView({
  contacts,
  canCreateTicket,
  onOpenTicketForContact,
}: {
  contacts: SupportContact[];
  canCreateTicket: boolean;
  onOpenTicketForContact: (contact: SupportContact) => void;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState("");
  const filtered = filterContacts(contacts, search);
  const primaryCount = contacts.filter((c) => c.isPrimary).length;

  return (
    <div className="s-list-region">
      <div className="s-kpi-strip" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiTotalContacts}</span>
          <span className="s-kpi-value">{contacts.length}</span>
        </div>
        <div className="s-kpi-cell">
          <span className="s-kpi-label">{t.kpiPrimaryContacts}</span>
          <span className="s-kpi-value">{primaryCount}</span>
        </div>
      </div>

      <div className="s-toolbar">
        <div className="s-toolbar-search">
          <input
            className="field"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchContactsPlaceholder}
            aria-label={t.searchContactsPlaceholder}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.emptyContactsTitle}>{t.emptyContactsBody}</EmptyState>
      ) : (
        <DataTable<SupportContact>
          label={t.contactsHeadline}
          rows={filtered}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "name",
              header: t.colContact,
              cell: (row) => (
                <div className="hlp-cell-stack">
                  <span style={{ fontWeight: 500, color: "var(--color-ink-100)" }}>{row.name}</span>
                  <span className="hlp-mono-muted">{row.accountId ?? row.id}</span>
                </div>
              ),
            },
            {
              key: "email",
              header: t.colEmail,
              cell: (row) => <span className="hlp-note-muted">{row.email ?? "—"}</span>,
            },
            {
              key: "phone",
              header: t.colPhone,
              cell: (row) => <span className="hlp-mono-muted">{row.phone ?? "—"}</span>,
            },
            {
              key: "role",
              header: t.colRole,
              cell: (row) => <StatusPill tone="neutral" label={row.role ?? "—"} />,
            },
            {
              key: "action",
              header: t.colAction,
              cell: (row) =>
                canCreateTicket ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onOpenTicketForContact(row)}
                  >
                    {t.openTicketForContactBtn}
                  </Button>
                ) : (
                  <span className="hlp-mono-muted">—</span>
                ),
            },
          ]}
        />
      )}
    </div>
  );
}
