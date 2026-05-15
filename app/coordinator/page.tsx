import { logoutAction } from "@/app/auth/actions";
import { requireCoordinatorUser } from "@/lib/auth";
import Link from "next/link";

export default async function CoordinatorDashboardPage() {
  const user = await requireCoordinatorUser();

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-blue-700">Coordinator workspace</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-950">Dashboard</h1>
            <p className="mt-2 text-sm text-slate-600">
              Signed in as {user.name}. Manage roles, candidates, interviews, and decisions.
            </p>
          </div>
          <form action={logoutAction}>
            <button
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800"
              type="submit"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Primary workflow</p>
          <p className="mt-2 text-xl font-semibold text-slate-950">Role pipelines</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Decision signal</p>
          <p className="mt-2 text-xl font-semibold text-slate-950">Structured feedback</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Access model</p>
          <p className="mt-2 text-xl font-semibold text-slate-950">Server-checked</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Link
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          href="/coordinator/roles"
        >
          <h2 className="text-base font-semibold text-slate-950">Job roles</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Create roles, define interview rounds, and set evaluation rubrics.
          </p>
        </Link>
      </div>
    </main>
  );
}
