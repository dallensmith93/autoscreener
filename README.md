# Autoscreener — Autonomous Recruiting Screener (SMB)

**Jack** is the product-facing AI layer: he guides job setup and candidate intake, extracts structured signals from resumes and answers, drafts follow-up questions, runs a transparent screening-and-routing pass, and summarizes applicants for internal reviewers. **Jack does not make final hire/no-hire decisions** and is not an employment-eligibility authority — hiring teams stay in control.

## What this MVP does

- **Employer:** Multi-step job creation (requirements, knockouts, hiring criteria), job detail with apply link, pipeline table, rich candidate review (extraction, screening, follow-ups, timeline, mock communications, notes).
- **Candidate:** Guided apply flow (contact, resume, role questions, review) with Jack copy; post-submit status and optional follow-up answers.
- **Intelligence:** Deterministic screening engine + optional OpenAI augmentation for extraction, follow-ups, screening narrative, and Jack summaries.
- **Persistence:** SQLite (Drizzle ORM) for jobs, candidates, extractions, follow-ups, screening payloads, summaries, timeline, notes, communication previews. Resumes stored on local disk under `apps/api/uploads/` (structured for later S3-style swap).

## Stack

| Layer | Choice |
|--------|--------|
| Monorepo | pnpm workspaces |
| Shared contracts | `packages/shared` (TypeScript types) |
| API | Node 20+, Express, Drizzle, better-sqlite3, Multer, Zod |
| Web | React 18, TypeScript, Vite, Tailwind, Framer Motion, React Router |
| AI | OpenAI API when `OPENAI_API_KEY` is set; high-quality heuristics when unset |

## Quick start

```bash
pnpm install
pnpm db:push          # creates / migrates SQLite at data/autoscreener.db
pnpm dev              # API :4000, Web :5173 (Vite proxies /api and /uploads)
```

Copy `.env.example` to `apps/api/.env` if you want live model calls:

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

## Scripts

| Command | Purpose |
|---------|---------|
| `pnpm dev` | Concurrent API + Vite dev |
| `pnpm build` | Build shared, API, and web |
| `pnpm db:push` | Apply Drizzle schema to SQLite |

## Architecture (high level)

```
apps/web          Candidate + employer UI, Jack panels, dashboards
apps/api          REST API, apply pipeline, Jack services, uploads
packages/shared   Job, candidate, screening, timeline types
data/             SQLite file (gitignored except .gitkeep)
```

**Main API routes**

- `GET/POST /api/jobs`, `GET/PATCH /api/jobs/:id`
- `POST /api/jobs/:id/applications` — multipart: `payload` JSON + optional `resume`
- `GET /api/candidates`, `GET /api/candidates/:id`
- `PATCH /api/candidates/:id/status`, `POST /api/candidates/:id/notes`
- `PATCH /api/candidates/:id/followups/:followUpId`

**Apply pipeline** (`services/applyPipeline.ts`): persist candidate → Jack extraction → follow-ups → deterministic + AI-refined screening → Jack summary → timeline + mock communications.

## Real vs mocked

| Capability | MVP behavior |
|------------|----------------|
| OpenAI | **Optional.** Without a key, extraction/screening/summary use on-device heuristics + rules. |
| Resume text | **`.txt` / `.md` read fully.** Other formats stored; plain-text extraction can be extended (e.g. pdf-parse) without API changes. |
| Email/SMS | **Mocked** (`communication_previews` + timeline). Demonstrates autonomous updates only. |
| Auth / RBAC | **Not in MVP** — demo trust boundary; add sessions + roles for production. |

## Phase build log (how we executed the request)

1. **Planning & architecture** — MVP scope, roles, journeys, stack, schema, routes; monorepo scaffold.
2. **Foundation** — Tooling, Tailwind theme, landing, Jack branding, dev proxy.
3. **Job + apply flows** — Multi-step employer and candidate experiences.
4. **Jack extraction** — Structured profile, inferred vs confirmed fields, follow-up generation.
5. **Screening engine** — Fit score, tiers, coverage, concerns, next-step recommendation, plain-language reasoning.
6. **Dashboard** — Pipeline, candidate detail, status controls.
7. **Communications** — Timeline, mock notifications, handoff previews.
8. **Persistence** — SQLite + full CRUD paths for the above.
9. **UX polish** — Trust copy, footer, motion, empty/loading patterns, nested-link fix.
10. **Hardening** — DB path fix, builds, smoke tests, this README.

## Database path note

The API resolves SQLite at **monorepo root** `data/autoscreener.db` (see `apps/api/src/db/index.ts`). If you see “no such table”, run `pnpm db:push` and ensure you are not pointing `DATABASE_URL` at a different file.

## License

Private / demo — assign a license when you productize.
