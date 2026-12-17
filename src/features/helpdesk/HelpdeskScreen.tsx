import { Button, ErrorNotice, Loading, Notice } from "@cadence/screen-ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onWrite, type Section } from "../../bridge/services";
import { scopeError, useCanvasReadOnly, useScope } from "../../bridge/scope";
import { clientFor } from "../../bridge/services";
import {
  createFavcrmMcpAdapter,
  hasContactsReadScope,
  hasContactsWriteScope,
  hasConversationsReadScope,
  hasCrmReadScope,
  hasCrmWriteScope,
  hasFullWriteScopes,
  isModuleDisabledError,
  type ConnectionTarget,
} from "../../domain/favcrm-mcp-adapter";
import type {
  ConnectionResolution,
  InboxConversation,
  SupportContact,
  SupportTicket,
  TicketStats,
  TicketStatus,
  WriteOutcome,
} from "../../domain/types";
import {
  ConversationDetailDrawer,
  TicketCreateDrawer,
  TicketDetailDrawer,
  type TicketPrefill,
} from "./HelpdeskDrawers";
import { HelpdeskLocaleProvider, useLocale } from "./locale";
import {
  ConnectionBanner,
  MissingScopeCard,
  ModuleDisabledCard,
  StatusPill,
  WriteScopeBanner,
} from "./uiParts";
import { ContactsView, ConversationsView, TicketsView } from "./Views";
import "./helpdesk.css";

const HOST_PUSH_TIMEOUT_MS = 15000;

const EMPTY_STATS: TicketStats = {
  open: 0,
  in_progress: 0,
  waiting_customer: 0,
  resolved: 0,
  closed: 0,
};

function initialLocale(): "en" | "zh-TW" {
  return typeof navigator !== "undefined" && /^zh\b/i.test(navigator.language ?? "")
    ? "zh-TW"
    : "en";
}

export default function HelpdeskScreen() {
  const snapshot = useScope();
  const locale = useRef<"en" | "zh-TW">(initialLocale());
  if (snapshot) locale.current = snapshot.presentationLocale;
  return (
    <HelpdeskLocaleProvider locale={locale.current}>
      <Mounted />
    </HelpdeskLocaleProvider>
  );
}

function Mounted() {
  const { t } = useLocale();
  const snapshot = useScope();
  const canvas = useCanvasReadOnly();
  const [unreachable, setUnreachable] = useState(false);

  useEffect(() => {
    if (snapshot) return;
    const timer = setTimeout(() => setUnreachable(true), HOST_PUSH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [snapshot]);

  const adapter = useMemo(
    () => (snapshot ? createFavcrmMcpAdapter(clientFor(snapshot.scope)) : null),
    [snapshot?.scope.installId, snapshot?.scope.digest],
  );

  const [connState, setConnState] = useState<ConnectionResolution | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [moduleDisabled, setModuleDisabled] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [connectBusy, setConnectBusy] = useState(false);

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [stats, setStats] = useState<TicketStats>(EMPTY_STATS);
  const [conversations, setConversations] = useState<InboxConversation[]>([]);
  const [contacts, setContacts] = useState<SupportContact[]>([]);

  const [detailTicket, setDetailTicket] = useState<SupportTicket | null>(null);
  const [createTicketOpen, setCreateTicketOpen] = useState(false);
  const [ticketPrefill, setTicketPrefill] = useState<TicketPrefill | null>(null);
  const [detailConversation, setDetailConversation] = useState<InboxConversation | null>(null);

  const activeSection: Section = snapshot?.route.section ?? "tickets";
  const routeTargetId = snapshot?.route.params?.id ?? snapshot?.route.record_id ?? null;

  const ticketsRef = useRef(tickets);
  ticketsRef.current = tickets;
  const convsRef = useRef(conversations);
  convsRef.current = conversations;
  const sectionRef = useRef(activeSection);
  sectionRef.current = activeSection;
  const routeTargetIdRef = useRef<string | null>(routeTargetId);
  routeTargetIdRef.current = routeTargetId;
  const requestSeqRef = useRef(0);
  const lastSectionKeyRef = useRef("");

  useEffect(() => {
    setDetailTicket(null);
    setDetailConversation(null);
  }, [activeSection]);

  const applyDeepLink = useCallback(
    (section: Section, loadedTickets: SupportTicket[], loadedConvs: InboxConversation[]) => {
      const targetId = routeTargetIdRef.current;
      if (!targetId) return;
      if (section === "tickets") {
        const hit = loadedTickets.find(
          (tkt) => tkt.id === targetId || String(tkt.ticketNumber) === targetId,
        );
        if (hit) setDetailTicket(hit);
      } else if (section === "conversations") {
        const hit = loadedConvs.find((c) => c.id === targetId);
        if (hit) setDetailConversation(hit);
      }
    },
    [],
  );

  const loadAll = useCallback(async () => {
    if (!adapter) return;
    const seq = ++requestSeqRef.current;
    setBusy(true);
    setLoadErr(null);
    setModuleDisabled(false);

    try {
      const res = await adapter.listConnections();
      if (seq !== requestSeqRef.current) return;
      setConnState(res);

      if (res.state !== "connected" || !res.connection) {
        setBusy(false);
        return;
      }

      const target: ConnectionTarget = {
        id: res.connection.id,
        revision: res.connection.revision,
      };
      const readCrm = hasCrmReadScope(res.connection);
      const readConvs = hasConversationsReadScope(res.connection);
      const readContacts = hasContactsReadScope(res.connection);

      const [tRes, statsRes, cRes, ctRes] = await Promise.all([
        readCrm
          ? adapter.listTickets(target, { limit: 50 })
          : Promise.resolve({ items: [], total: 0 }),
        readCrm ? adapter.getTicketStats(target) : Promise.resolve(EMPTY_STATS),
        readConvs
          ? adapter.listConversations(target, { limit: 25 })
          : Promise.resolve({ items: [], total: 0 }),
        readContacts ? adapter.listContacts(target, { limit: 50 }) : Promise.resolve([]),
      ]);

      if (seq !== requestSeqRef.current) return;
      setTickets(tRes.items);
      setStats(statsRes);
      setConversations(cRes.items);
      setContacts(ctRes);
      setDetailTicket((prev) =>
        prev ? (tRes.items.find((x) => x.id === prev.id) ?? prev) : null,
      );
      applyDeepLink(sectionRef.current, tRes.items, cRes.items);
    } catch (e) {
      if (seq !== requestSeqRef.current) return;
      if (isModuleDisabledError(e)) {
        setModuleDisabled(true);
      } else {
        setLoadErr(e instanceof Error ? e.message : "Failed to load helpdesk records.");
      }
    } finally {
      if (seq === requestSeqRef.current) setBusy(false);
    }
  }, [adapter, applyDeepLink]);

  useEffect(() => {
    if (!adapter) return;
    void loadAll();
    return onWrite(() => {
      void loadAll();
    });
  }, [adapter, loadAll]);

  useEffect(() => {
    const key = `${activeSection}:${routeTargetId ?? ""}`;
    if (key === lastSectionKeyRef.current) return;
    lastSectionKeyRef.current = key;
    if (connState?.state === "connected") {
      applyDeepLink(activeSection, ticketsRef.current, convsRef.current);
    }
  }, [activeSection, routeTargetId, connState?.state, applyDeepLink]);

  if (!snapshot) {
    const err = scopeError();
    if (err || unreachable) {
      return (
        <div className="app-outlet hlp-root">
          <ErrorNotice>{err ?? "Workspace bridge timed out."}</ErrorNotice>
        </div>
      );
    }
    return (
      <div className="app-outlet hlp-root">
        <Loading>{t.loadingApp}</Loading>
      </div>
    );
  }

  const canConnect = snapshot.actions.includes("mcp.connect");
  const canCallWrite = !canvas && snapshot.actions.includes("mcp.write");
  const activeConn = connState?.connection ?? null;
  const target: ConnectionTarget | null = activeConn
    ? { id: activeConn.id, revision: activeConn.revision }
    : null;
  const hasCrmRead = hasCrmReadScope(activeConn);
  const hasConvsRead = hasConversationsReadScope(activeConn);
  const hasContactsRead = hasContactsReadScope(activeConn);
  const hasCrmWrite = canCallWrite && hasCrmWriteScope(activeConn);
  const hasContactsWrite = canCallWrite && hasContactsWriteScope(activeConn);

  const handleConnect = async (writeScopes: boolean, existingId?: string | null) => {
    if (!adapter || !canConnect || connectBusy) return;
    setConnectBusy(true);
    setLoadErr(null);
    try {
      await adapter.startConnect(activeSection, writeScopes, existingId);
      await loadAll();
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : "Authorization could not start.");
    } finally {
      setConnectBusy(false);
    }
  };

  const handleOutcomeNotice = (outcome: WriteOutcome<unknown>, fallback: string) => {
    if (outcome.pendingApproval) {
      const ref = outcome.approvalId ? ` (#${outcome.approvalId})` : "";
      setNoticeBanner(`${outcome.message ?? t.approvalQueuedNotice}${ref}`);
    } else {
      setNoticeBanner(fallback);
    }
  };

  const headerTitle =
    activeSection === "tickets"
      ? t.ticketsHeadline
      : activeSection === "conversations"
        ? t.conversationsHeadline
        : t.contactsHeadline;
  const headerSubhead =
    activeSection === "tickets"
      ? t.ticketsSubhead
      : activeSection === "conversations"
        ? t.conversationsSubhead
        : t.contactsSubhead;

  return (
    <div className="app-outlet hlp-root">
      <div className="hlp-row-between">
        <div>
          <div className="hlp-header-meta">
            <h2 className="hlp-title">{headerTitle}</h2>
            <StatusPill tone="info" label={t.workspaceLabel} />
          </div>
          <p className="hlp-subtitle">{headerSubhead}</p>
        </div>

        <div className="hlp-actions">
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => void loadAll()}>
            {t.refreshBtn}
          </Button>
          {hasCrmWrite && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setTicketPrefill(null);
                setCreateTicketOpen(true);
              }}
            >
              {t.newTicketBtn}
            </Button>
          )}
        </div>
      </div>

      {canvas && <Notice>{t.readOnlyCanvasNotice}</Notice>}

      {noticeBanner && (
        <Notice>
          <div className="hlp-row-between">
            <span>{noticeBanner}</span>
            <Button variant="ghost" size="sm" onClick={() => setNoticeBanner(null)}>
              {t.closeBtn}
            </Button>
          </div>
        </Notice>
      )}

      {loadErr && <ErrorNotice>{loadErr}</ErrorNotice>}

      {connState === null ? (
        <Loading>{t.loadingApp}</Loading>
      ) : connState.state !== "connected" ? (
        <ConnectionBanner
          resolution={connState}
          canConnect={canConnect && !canvas}
          busy={connectBusy}
          error={loadErr}
          onConnect={(id) => void handleConnect(false, id)}
          onRetry={() => void loadAll()}
        />
      ) : moduleDisabled ? (
        <ModuleDisabledCard />
      ) : (
        <>
          {canCallWrite && canConnect && !hasFullWriteScopes(activeConn) && (
            <WriteScopeBanner
              busy={connectBusy}
              onAuthorizeWrite={() => void handleConnect(true, activeConn?.id)}
            />
          )}

          {activeSection === "tickets" &&
            (!hasCrmRead ? (
              <MissingScopeCard
                title={t.partialScopeTicketsTitle}
                body={t.partialScopeTicketsBody}
                canConnect={canConnect && !canvas}
                busy={connectBusy}
                onAuthorize={() => void handleConnect(false, activeConn?.id)}
              />
            ) : (
              <TicketsView
                tickets={tickets}
                stats={stats}
                onSelectTicket={(ticket) => setDetailTicket(ticket)}
              />
            ))}

          {activeSection === "conversations" &&
            (!hasConvsRead ? (
              <MissingScopeCard
                title={t.partialScopeInboxTitle}
                body={t.partialScopeInboxBody}
                canConnect={canConnect && !canvas}
                busy={connectBusy}
                onAuthorize={() => void handleConnect(false, activeConn?.id)}
              />
            ) : (
              <ConversationsView
                conversations={conversations}
                onSelectConversation={(conv) => setDetailConversation(conv)}
              />
            ))}

          {activeSection === "customers" &&
            (!hasContactsRead ? (
              <MissingScopeCard
                title={t.partialScopeContactsTitle}
                body={t.partialScopeContactsBody}
                canConnect={canConnect && !canvas}
                busy={connectBusy}
                onAuthorize={() => void handleConnect(false, activeConn?.id)}
              />
            ) : (
              <ContactsView
                contacts={contacts}
                canCreateTicket={hasCrmWrite}
                onOpenTicketForContact={(ct) => {
                  setTicketPrefill({
                    accountId: ct.accountId ?? undefined,
                    contactName: ct.name,
                    contactEmail: ct.email ?? undefined,
                    contactPhone: ct.phone ?? undefined,
                  });
                  setCreateTicketOpen(true);
                }}
              />
            ))}
        </>
      )}

      {detailTicket && adapter && target && (
        <TicketDetailDrawer
          adapter={adapter}
          connection={target}
          ticket={detailTicket}
          canUpdateStatus={hasCrmWrite}
          canReadNotes={hasContactsRead}
          canWriteNotes={hasContactsWrite}
          onClose={() => setDetailTicket(null)}
          onStatusChanged={async (outcome, nextStatus: TicketStatus) => {
            handleOutcomeNotice(outcome, `${t.ticketStatusUpdatedMsg} (${nextStatus})`);
            await loadAll();
          }}
          onOutcomeNotice={handleOutcomeNotice}
        />
      )}

      {detailConversation && adapter && target && (
        <ConversationDetailDrawer
          adapter={adapter}
          connection={target}
          conversation={detailConversation}
          canCreateTicket={hasCrmWrite}
          onClose={() => setDetailConversation(null)}
          onEscalate={(prefill) => {
            setDetailConversation(null);
            setTicketPrefill(prefill);
            setCreateTicketOpen(true);
          }}
        />
      )}

      {createTicketOpen && adapter && target && (
        <TicketCreateDrawer
          adapter={adapter}
          connection={target}
          contacts={contacts}
          prefill={ticketPrefill}
          onClose={() => {
            setCreateTicketOpen(false);
            setTicketPrefill(null);
          }}
          onSaved={async (outcome) => {
            handleOutcomeNotice(outcome, t.ticketCreatedMsg);
            await loadAll();
          }}
        />
      )}
    </div>
  );
}
