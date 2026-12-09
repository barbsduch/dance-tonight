# Dance Tonight

A web app for finding Afro-Latin dance nights (salsa, bachata, kizomba and more) near you, tonight or this week.
Two account types: **Dancer** (find and save events) and **Organiser** (publish events).

Built for the Tech Fleet AI Development Residency (Fall/Winter 2026), Week 3 coding challenge, Premium track.

## Status
Setup only. No app code yet. Coding starts when the PRD (Product Requirements Document) in `docs/prd/` is approved.

## Stack
| Part | Tool |
|---|---|
| Framework | Next.js + TypeScript |
| Components | MUI (Material UI) |
| Hosting | Vercel |
| Database and login | Supabase |
| DNS and security | Cloudflare |
| AI models | OpenRouter |
| Coding agent | Claude Code |

## Folders
- `Week 3 Coding Challenge/`: the app code and the week's `SUBMISSION.md`
- `docs/prd/`: the PRD, the source of truth
- `docs/adr/`: architecture decision records

## How to run (once the app is scaffolded)
1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env.local` and add the real keys (never commit them).
3. `cd "Week 3 Coding Challenge"` then `npm install` then `npm run dev`.
4. Open http://localhost:3000.

## How we work
Every change goes on a branch, then a pull request, then a merge into `main`. Each piece of work has a ticket on the Kanban board in Notion (06 · Execution), kept in the right status.
