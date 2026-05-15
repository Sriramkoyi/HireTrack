import Link from "next/link";
import { createRoleAction } from "@/app/coordinator/roles/actions";
import { requireCoordinatorUser } from "@/lib/auth";

type NewRolePageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function NewRolePage({ searchParams }: NewRolePageProps) {
  await requireCoordinatorUser();
  const params = await searchParams;
  const error = params?.error;

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-8">
      <Link className="text-sm font-medium text-blue-700" href="/coordinator/roles">
        Back to roles
      </Link>
      <h1 className="mt-3 text-2xl font-semibold text-slate-950">Create job role</h1>
      <p className="mt-2 text-sm text-slate-600">
        Start with the role basics. Rounds and evaluation areas are added on the next screen.
      </p>

      {error ? (
        <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <form action={createRoleAction} className="mt-6 space-y-5 rounded-lg border border-slate-200 bg-white p-6">
        <label className="block text-sm font-medium text-slate-800">
          Title
          <input
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            name="title"
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Description
          <textarea
            className="mt-1 min-h-32 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
            name="description"
          />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Status
          <select
            className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
            defaultValue="Open"
            name="status"
          >
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
          </select>
        </label>
        <button
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white"
          type="submit"
        >
          Create role
        </button>
      </form>
    </main>
  );
}
