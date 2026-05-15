import { logoutAction } from "@/app/auth/actions";
import { requireCoordinatorUser } from "@/lib/auth";
import Link from "next/link";

export default async function CoordinatorDashboardPage() {
  const user = await requireCoordinatorUser();

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Coordinator dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            Signed in as {user.name}. Roles, candidates, and upcoming interviews will live here.
          </p>
        </div>
        <form action={logoutAction}>
          <button
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800"
            type="submit"
          >
            Sign out
          </button>
        </form>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Link
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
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
