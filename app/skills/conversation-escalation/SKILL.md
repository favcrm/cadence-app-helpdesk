---
name: conversation-escalation
description: Review omnichannel inbox conversation timelines (`list_conversations`, `get_conversation_messages`) and escalate unresolved issues into tracked support tickets.
---

# Conversation Escalation

1. **Review inbox threads safely:**
   - Call `list_conversations` (filter by `channel` or `status`) to spot active or unread threads across WhatsApp, email, SMS, Instagram, or webchat.
   - Call `get_conversation_messages` with `conversationId` to verify exact customer complaints, order/invoice numbers, and timeline before opening a ticket.
2. **Escalate into `create_ticket`:**
   - Summarize the timeline into a concise `subject` and `description`.
   - Set `source` to match the conversation (`email`, `phone`, `portal`, etc.), preserve `accountId` / `contactName` / `contactEmail`, and link the conversation ID inside the description or a pinned internal ticket note.
3. **Messaging safety:**
   - Reading threads requires `conversations:read`. Sending outbound replies stays separate from this helpdesk triage flow.
