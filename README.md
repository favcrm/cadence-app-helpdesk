# Support Tickets & Helpdesk — Powered by FavCRM

Cadence sandboxed app (`@cadence/app-helpdesk`) for support ticket triage, internal case notes, inbox thread escalation, and contact lookup backed by FavCRM over OAuth 2.1 MCP (`crm:read`, `crm:write`, `contacts:read`, `contacts:write`, `conversations:read`).

## Scripts

- `bun install` — install local build & UI dependencies
- `bun run typecheck` — strict TypeScript validation across `src/`
- `bun run build` — build partitioned `runtime.js` + `client.js` + `helpdesk.css` + `screens.json`
- `bun run verify` — offline integrity, provenance, lockfile, and CSP safety verification
- `bun run test` — run unit and screen bundle contract tests
- `bun run package` — verify and produce deterministic `dist/helpdesk-<hash12>.zip`
- `bun run dev` — synthetic offline host preview on `http://localhost:3197/dev/preview/`
- `bun run dev:sandbox -- --dry-run` — build, package, and inspect sandbox sync payload for `demo-company`
