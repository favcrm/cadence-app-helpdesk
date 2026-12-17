---
app: helpdesk
title: Support Tickets & Helpdesk
version: '0.1.1'
summary: Triage customer support tickets, track SLA status transitions, inspect inbox threads, and record internal case notes — Powered by FavCRM.
needs:
  connections: []
  requires:
    contracts: {app-screens: [1], screen-records: [1], screen-startup: [1]}
listing:
  tagline: Triage support tickets, escalate inbox threads, and log case notes — FavCRM
  category: customers
  tags: [helpdesk, support-tickets, sla, inbox, favcrm]
  icon: assets/helpdesk.svg
  publisher:
    name: FavCRM
  about: Support Tickets & Helpdesk connects your service desk queue, messaging inbox threads, and customer contacts directly inside Cadence — Powered by FavCRM. Backed by public OAuth 2.1 MCP (`crm:read/write`, `contacts:read/write`, `conversations:read`), teams monitor ticket status stats (`open`, `in_progress`, `waiting_customer`, `resolved`, `closed`), update ticket states cleanly, inspect WhatsApp/Email/SMS conversation timelines, escalate unresolved conversations into tracked tickets, and record pinned internal case notes with owner-approval safeguards.
  can:
    - Track support ticket queue counts by status and filter tickets by status, priority, or search query
    - Create new support tickets linked to customer accounts and transition ticket workflow statuses
    - Inspect omnichannel inbox conversations and escalate unresolved threads into tracked tickets
    - Attach pinned internal case notes on tickets without sending unintended external replies
  screenshots:
    - file: assets/screenshot-tickets.svg
      caption: Support ticket queue with live KPIs, priorities, and notes
    - file: assets/screenshot-conversations.svg
      caption: Inbox thread inspector with one-click ticket escalation
  changes:
    - version: '0.1.1'
      notes:
        - Trimmed manifest tagline and screenshot captions for Admin Catalogue
    - version: '0.1.0'
      notes:
        - Initial Powered by FavCRM release with Tickets, Inbox Threads, and Contacts views
        - Added live get_ticket_stats KPI strip, status workflow transitions, and pinned internal case notes
        - Added one-click Escalate to Ticket flow from Inbox conversation message timelines
  setup: []
  data:
    stores:
      - Support tickets, ticket notes, inbox threads, and contact records stay in FavCRM
      - OAuth tokens are held by the Cadence host connector; this app stores no local credentials or databases
    personal: true
  i18n:
    zh-TW:
      title: 客服工單與服務台
      tagline: 追蹤客服工單進度、記錄內部案件備註並從客訴對話一鍵開單 — Powered by FavCRM
      summary: 透過已連結的 FavCRM 帳戶，在 Cadence 集中處理客服工單分流、狀態切換、內部備註與全通路客訴對話。
      about: 客服工單與服務台將客服工單佇列、多渠道對話紀錄與客戶聯絡人整合進 Cadence 工作台 — Powered by FavCRM。透過公開 OAuth 2.1 MCP（`crm:read/write`、`contacts:read/write`、`conversations:read`），團隊可即時檢視各狀態工單統計、依優先順序篩選案件、更新處理進度、檢視 WhatsApp／Email／SMS 客訴歷史並一鍵升級為正式工單，同時於工單附加置頂內部備註。
      can:
        - 即時掌握各狀態客服工單統計，依狀態、緊急程度與關鍵字精準篩選
        - 建立綁定客戶帳戶的客服工單，並安全推進開單至結案狀態
        - 查閱全通路收件匣對話紀錄，並一鍵升級為追蹤工單
        - 新增與置頂工單內部案件備註，保持溝通脈絡清晰
    zh-HK:
      title: 客服工單與支援中心
      tagline: 分流客服工單、檢視收件匣對話並記錄內部備註 — Powered by FavCRM
      summary: 透過已連結的 FavCRM 帳戶，統一處理客服工單、狀態推進、內部案件筆記與多渠道對話升級。
      about: 客服工單與支援中心讓支援團隊在 Cadence 直接處理工單分流與客戶對話跟進 — Powered by FavCRM。經由公開 OAuth 2.1 MCP 連接後，團隊可實時掌握各狀態工單數量、推進工單處理進度、查閱 WhatsApp 及 Email 等對話脈絡並一鍵轉為追蹤工單，同時於案件附加置頂內部備註。
      can:
        - 實時檢視工單狀態分佈統計，按優先順序及搜尋快速分流案件
        - 建立關聯客戶的支援工單，並在工作台內切換處理階段
        - 翻查收件匣訊息歷程，快速將客訴對話升級為正式工單
        - 為工單撰寫並置頂內部處理備註，確保交接完整
---

# Support Tickets & Helpdesk — Powered by FavCRM

A generic customer support triage, internal case-note, and inbox-to-ticket escalation console for
Cadence workspaces, backed by FavCRM's public OAuth 2.1 + Streamable HTTP MCP endpoint
(`https://api.favcrm.io/mcp/oauth`).

## Architecture & Trust Boundary

- **FavCRM as single source of truth:** Support tickets, ticket status statistics, internal notes,
  inbox threads, and contact profiles remain anchored in FavCRM.
- **Granular read vs write scopes:**
  - Core ticket reads require `crm:read`; optional Inbox Threads require `conversations:read`; optional Contacts require `contacts:read`.
  - Creating tickets or updating statuses steps up to `crm:write`; creating ticket notes steps up to `contacts:write`.
- **Internal triage safety:** Writing internal ticket notes (`create_note`) never sends external customer replies. Customer messaging remains gated separately in the Inbox/Workroom workflow.

## Bundled Agent Skills

1. `ticket-triage` — Summarize `get_ticket_stats`, filter `open` / `in_progress` queues by priority, and advance `update_ticket_status`.
2. `internal-case-notes` — Inspect `list_notes` (`entityType: "ticket"`) and leave concise pinned handoff notes (`create_note`).
3. `conversation-escalation` — Read `list_conversations` / `get_conversation_messages` and escalate unresolved issues with `create_ticket`.
