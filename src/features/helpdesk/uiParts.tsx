import { Button, ErrorNotice, Notice } from "@cadence/screen-ui";
import type {
  ConnectionResolution,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "../../domain/types";
import { useLocale } from "./locale";

export type PillTone = "neutral" | "ok" | "warn" | "fail" | "info";

export function StatusPill({ tone = "neutral", label }: { tone?: PillTone; label: string }) {
  return (
    <span className="s-pill" data-tone={tone}>
      {label}
    </span>
  );
}

export function TicketStatusPill({ status }: { status: TicketStatus }) {
  const { t } = useLocale();
  const labels: Record<TicketStatus, string> = {
    open: t.statusOpen,
    in_progress: t.statusInProgress,
    waiting_customer: t.statusWaiting,
    resolved: t.statusResolved,
    closed: t.statusClosed,
  };
  const tone: PillTone =
    status === "resolved"
      ? "ok"
      : status === "closed"
        ? "neutral"
        : status === "in_progress"
          ? "info"
          : "warn";
  return <StatusPill tone={tone} label={labels[status]} />;
}

export function TicketPriorityPill({ priority }: { priority: TicketPriority }) {
  const { t } = useLocale();
  const labels: Record<TicketPriority, string> = {
    critical: t.priorityCritical,
    high: t.priorityHigh,
    medium: t.priorityMedium,
    low: t.priorityLow,
  };
  const tone: PillTone =
    priority === "critical"
      ? "fail"
      : priority === "high"
        ? "warn"
        : priority === "medium"
          ? "info"
          : "neutral";
  return <StatusPill tone={tone} label={labels[priority]} />;
}

export function TicketCategoryPill({ category }: { category: TicketCategory }) {
  const { t } = useLocale();
  const labels: Record<TicketCategory, string> = {
    bug: t.catBug,
    feature_request: t.catFeature,
    account: t.catAccount,
    billing: t.catBilling,
    general: t.catGeneral,
    other: t.catOther,
  };
  return <StatusPill tone="neutral" label={labels[category]} />;
}

export function ChannelPill({ channel }: { channel: string }) {
  return <StatusPill tone="info" label={channel.toUpperCase()} />;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return iso.length >= 10 ? iso.slice(0, 10) : iso;
}

export function ConnectionBanner({
  resolution,
  canConnect,
  busy,
  error,
  onConnect,
  onRetry,
}: {
  resolution: ConnectionResolution;
  canConnect: boolean;
  busy: boolean;
  error: string | null;
  onConnect: (reconnectId?: string | null) => void;
  onRetry: () => void;
}) {
  const { t } = useLocale();

  if (resolution.state === "refused") {
    return (
      <div className="s-connect-card" role="region" aria-label={t.moduleDisabledTitle}>
        <h3>{t.moduleDisabledTitle}</h3>
        <ErrorNotice>{error ?? resolution.message ?? t.moduleDisabledBody}</ErrorNotice>
        <Button variant="secondary" size="sm" disabled={busy} onClick={onRetry}>
          {t.refreshBtn}
        </Button>
      </div>
    );
  }

  if (resolution.state === "ambiguous") {
    return (
      <div className="s-connect-card" role="region" aria-label={t.ambiguousTitle}>
        <h3>{t.ambiguousTitle}</h3>
        <p>{t.ambiguousBody}</p>
        <Button variant="secondary" size="sm" disabled={busy} onClick={onRetry}>
          {t.refreshBtn}
        </Button>
      </div>
    );
  }

  if (resolution.state === "needs_reauth") {
    return (
      <div className="s-connect-card" role="region" aria-label={t.reauthTitle}>
        <h3>{t.reauthTitle}</h3>
        <p>{t.reauthBody}</p>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        {canConnect && (
          <Button
            variant="primary"
            size="sm"
            disabled={busy}
            onClick={() => onConnect(resolution.connection?.id)}
          >
            {busy ? t.connectingBtn : t.reauthBtn}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="s-connect-card" role="region" aria-label={t.connectTitle}>
      <h3>{t.connectTitle}</h3>
      <p>{t.connectBody}</p>
      {error && <ErrorNotice>{error}</ErrorNotice>}
      {canConnect && (
        <Button variant="primary" size="sm" disabled={busy} onClick={() => onConnect(null)}>
          {busy ? t.connectingBtn : t.connectBtn}
        </Button>
      )}
    </div>
  );
}

export function WriteScopeBanner({
  busy,
  onAuthorizeWrite,
}: {
  busy: boolean;
  onAuthorizeWrite: () => void;
}) {
  const { t } = useLocale();
  return (
    <Notice>
      <div className="hlp-row-between">
        <span className="hlp-note-muted">{t.readOnlyNotice}</span>
        <Button variant="primary" size="sm" disabled={busy} onClick={onAuthorizeWrite}>
          {busy ? t.connectingBtn : t.enableWriteBtn}
        </Button>
      </div>
    </Notice>
  );
}

export function MissingScopeCard({
  title,
  body,
  canConnect,
  busy,
  onAuthorize,
}: {
  title: string;
  body: string;
  canConnect: boolean;
  busy: boolean;
  onAuthorize: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="s-connect-card" role="region" aria-label={title}>
      <h3>{title}</h3>
      <p>{body}</p>
      {canConnect && (
        <Button variant="primary" size="sm" disabled={busy} onClick={onAuthorize}>
          {busy ? t.connectingBtn : t.authorizeMissingBtn}
        </Button>
      )}
    </div>
  );
}

export function ModuleDisabledCard() {
  const { t } = useLocale();
  return (
    <div className="s-connect-card">
      <h3>{t.moduleDisabledTitle}</h3>
      <p>{t.moduleDisabledBody}</p>
    </div>
  );
}
