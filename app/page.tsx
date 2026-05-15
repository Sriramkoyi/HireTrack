import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col justify-center px-6 py-10">
      <div className="space-y-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
          Interview Scheduling Platform
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-normal text-slate-950">
          Run structured hiring loops from role setup to final decision.
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-slate-700">
          Coordinators define role-specific rounds and rubrics, interviewers submit
          structured feedback, and candidate decisions stay tied to the actual signal.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white"
            href="/login"
          >
            Sign in
          </Link>
          <Link
            className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-900"
            href="/register"
          >
            Create account
          </Link>
        </div>
      </div>
    </main>
  );
}
