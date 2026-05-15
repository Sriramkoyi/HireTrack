# HireTrack

HireTrack is a local-first interview scheduling platform for structured hiring loops. Coordinators define role-specific rounds and evaluation rubrics, add candidates, schedule interviews, and review feedback. Interviewers see only their assigned interviews and submit structured feedback against the role rubric.

## Setup & Run

Prerequisites:

- Node.js 20 or newer
- npm

Install dependencies:

```bash
npm install
```

Create the local environment file:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Create the SQLite database:

```bash
npx prisma migrate dev
```

If Prisma migration fails locally, use the checked-in migration SQL directly:

```bash
npx prisma db execute --file prisma/migrations/20260515073600_init/migration.sql --schema prisma/schema.prisma
```

Seed demo users:

```bash
npm run prisma:seed
```

Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Demo accounts:

- Coordinator: `coordinator@example.com` / `Password123!`
- Interviewer: `interviewer@example.com` / `Password123!`

## Tech Stack & Rationale

- **Next.js + React + TypeScript**: full-stack app structure, server-rendered pages, form-based server actions, and compile-time safety for workflow states.
- **Prisma + SQLite**: relational data model with local persistence and no external database service required for reviewers.
- **bcryptjs**: one-way password hashing for registered users.
- **HTTP-only cookie sessions**: simple database-backed session storage without exposing session tokens to browser JavaScript.
- **Zod**: validation for form inputs and workflow payloads.
- **Tailwind CSS**: fast, readable UI styling with minimal custom CSS.

SQLite was chosen because the submission only needs to run locally. The schema is relational and portable enough to move to PostgreSQL for production.

## Architectural Overview

- `app/` contains route segments and server actions.
- `app/auth/actions.ts` handles registration, login, and logout.
- `app/coordinator/` contains coordinator workflows: roles, candidates, scheduling, and decisions.
- `app/interviewer/` contains interviewer workflows: assigned interviews and feedback.
- `lib/auth.ts` resolves the current user from the HTTP-only session cookie.
- `lib/permissions.ts` centralizes role and ownership checks.
- `lib/workflow.ts` centralizes state-transition rules.
- `lib/validations.ts` centralizes Zod schemas.
- `lib/role-locks.ts` prevents rubric changes after feedback exists.
- `prisma/schema.prisma` defines persisted entities and relationships.
- `prisma/migrations/` contains the initial database migration.

## Implemented Scope

- Register, sign in, and sign out
- Hashed password storage
- Coordinator and interviewer role flags
- Protected coordinator and interviewer surfaces
- Coordinator role creation
- Ordered rounds with unique order per role
- Role-scoped evaluation areas
- Rubric lock once feedback exists
- Candidate creation for open roles
- Candidate starts at first round
- Candidate detail with pipeline and feedback history
- Interview scheduling for current round
- Future-time validation
- Interviewer permission validation
- Interview overlap warning
- Assigned interviewer dashboard
- Feedback submission after scheduled time
- Per-area ratings and overall recommendation
- Feedback editing until candidate advances or becomes terminal
- Candidate advancement with completed-feedback requirement
- Hired, Rejected, and Withdrawn terminal decisions
- Basic filtering, sorting, and pagination on long-list surfaces

## Authorization Notes

Authorization is enforced server-side in server actions and protected pages.

- Non-coordinators cannot manage roles, candidates, schedules, or decisions.
- Coordinators can manage only roles they created.
- Interviewers see only interviews assigned to them.
- Only the assigned interviewer can submit or edit feedback.
- Feedback editing is blocked after the candidate advances past that round or becomes terminal.

## AI Tools Used

AI assistance was used to plan the architecture, draft the Prisma schema, implement server actions/pages, and maintain an incremental build sequence. Generated code was reviewed and adjusted for authorization boundaries, validation behavior, and workflow rules. The implementation was built incrementally with meaningful commits rather than one large generated drop.

## Assumptions

- A role is managed by the coordinator who created it.
- Candidates are internal records added by coordinators; there is no public candidate portal.
- Interview scheduling is manual and does not integrate with external calendars.
- Overlapping interviewer schedules produce a visible warning but do not block scheduling.
- SQLite is acceptable because local run is the target deliverable.

## Trade-Offs

- UI polish is intentionally simple; correctness and workflow coverage were prioritized.
- Availability matching, email notifications, and calendar integration were skipped because they are explicitly out of scope.
- The scheduling conflict behavior warns instead of blocking, matching the required behavior while leaving stricter blocking as future work.
- Feedback analytics are limited to visible per-candidate feedback; deeper aggregate charts are future work.
- Some edit/delete flows for role configuration are limited because the key requirement is locking configuration after feedback exists.

## Future Work

- Add richer candidate and interview list filtering across all coordinator dashboards.
- Add strict conflict blocking as an optional scheduling mode.
- Add aggregate score visualizations by evaluation area.
- Add export of a candidate feedback packet.
- Add automated tests for authorization and workflow state transitions.
- Add Docker support for one-command local startup.

## Useful Commands

```bash
npm run dev
npm run build
npx tsc --noEmit
npm run prisma:seed
```
