# Interview Scheduling Platform

Hackathon implementation for a structured interview scheduling and feedback workflow.

## Setup & Run

```bash
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev
```

Seed users are planned for local review:

- `coordinator@example.com` / `Password123!`
- `interviewer@example.com` / `Password123!`

## Tech Stack & Rationale

- **Next.js + TypeScript** for a fast full-stack app with server-side authorization.
- **Prisma + SQLite** for a relational model with local persistence and simple reviewer setup.
- **bcryptjs** for one-way password hashing.
- **Zod** for request and form validation.
- **Tailwind CSS** for clear, low-friction UI.

## Architecture

- `app/` contains route surfaces for public auth, coordinator workflows, and interviewer workflows.
- `lib/prisma.ts` owns the Prisma client.
- `lib/permissions.ts` centralizes role and ownership authorization checks.
- `lib/workflow.ts` centralizes state-transition rules.
- `lib/validations.ts` centralizes Zod schemas for form/API validation.
- `prisma/schema.prisma` defines the persisted relational data model.

## Current Status

Initial scaffold and data model are in progress. Business workflows will be implemented incrementally with meaningful commits.
