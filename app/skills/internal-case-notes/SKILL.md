---
name: internal-case-notes
description: Read and record internal handoff notes on support tickets (`list_notes`, `create_note`) using `entityType: "ticket"` without messaging customers.
---

# Internal Case Notes

1. **Inspect existing context first:**
   - Call `list_notes` with `entityType: "ticket"` and `entityId: "<ticketId>"` before proposing new troubleshooting steps so repeated questions are avoided.
2. **Write structured, actionable notes:**
   - Call `create_note` with `entityType: "ticket"`, `entityId: "<ticketId>"`, `body`, and `isPinned: true` for critical handoffs, reproduction steps, or refund/billing references.
3. **Scope awareness:**
   - `list_notes` and `create_note` require `contacts:read` / `contacts:write`. Internal notes are visible only to team staff and never trigger external customer sends.
