---
name: ticket-triage
description: Monitor support ticket statistics, prioritize open and critical issues, and update ticket statuses cleanly over FavCRM OAuth MCP (`crm:read`, `crm:write`).
---

# Support Ticket Triage

Follow this workflow when triaging support tickets:

1. **Assess queue health:**
   - Call `get_ticket_stats` first to inspect counts across `open`, `in_progress`, `waiting_customer`, `resolved`, and `closed`.
   - Call `list_tickets` filtered by `status` or `priority` (`critical`, `high`, `medium`, `low`) and inspect any tickets flagged with unread activity or `needsFollowUp`.
2. **Keep ticket metadata accurate:**
   - When calling `create_ticket`, assign clear `subject`, `description`, `category` (`bug`, `feature_request`, `account`, `billing`, `general`, `other`), `priority`, `source`, and link `accountId` whenever a CRM customer record exists.
3. **Advance workflow states cleanly:**
   - Use `update_ticket_status` to move tickets from `open` -> `in_progress` -> `waiting_customer` / `resolved` -> `closed`.
   - Respect FavCRM approval queues whenever a write returns `pendingApproval`.
