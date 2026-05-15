import Link from "next/link";
import { requireCoordinatorUser } from "@/lib/auth";
import { defaultPageSize } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

type RolesPageProps = {
  searchParams?: Promise<{
    status?: "Open" | "Closed";
    page?: string;
  }>;
};

export default async function RolesPage({ searchParams }: RolesPageProps) {
  const user = await requireCoordinatorUser();
  const params = await searchParams;
  const page = Math.max(Number(params?.page ?? "1"), 1);
  const status = params?.status;

  const where = {
    coordinatorId: user.id,
    ...(status ? { status } : {})
  };

  const [roles, total] = await Promise.all([
    prisma.jobRole.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * defaultPageSize,
      take: defaultPageSize,
      include: {
        _count: {
          select: {
            rounds: true,
            evaluationAreas: true,
            candidates: true
          }
        }
      }
    }),
    prisma.jobRole.count({ where })
  ]);

  const totalPages = Math.max(Math.ceil(total / defaultPageSize), 1);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link className="text-sm font-medium text-blue-700" href="/coordinator">
            Back to dashboard
          </Link>
          <h1 className="mt-3 text-2xl font-semibold text-slate-950">Job roles</h1>
          <p className="mt-2 text-sm text-slate-600">
            Manage the role-specific interview loops and evaluation rubrics.
          </p>
        </div>
        <Link
          className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white"
          href="/coordinator/roles/new"
        >
          New role
        </Link>
      </div>

      <form className="mt-6 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium text-slate-800">
          Status
          <select
            className="mt-1 block rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            defaultValue={status ?? ""}
            name="status"
          >
            <option value="">All</option>
            <option value="Open">Open</option>
            <option value="Closed">Closed</option>
          </select>
        </label>
        <button
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800"
          type="submit"
        >
          Apply
        </button>
      </form>

      <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Rounds</th>
              <th className="px-4 py-3 font-medium">Areas</th>
              <th className="px-4 py-3 font-medium">Candidates</th>
            </tr>
          </thead>
          <tbody>
            {roles.map((role) => (
              <tr className="border-t border-slate-200" key={role.id}>
                <td className="px-4 py-3">
                  <Link className="font-medium text-blue-700" href={`/coordinator/roles/${role.id}`}>
                    {role.title}
                  </Link>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-500">{role.description}</p>
                </td>
                <td className="px-4 py-3">{role.status}</td>
                <td className="px-4 py-3">{role._count.rounds}</td>
                <td className="px-4 py-3">{role._count.evaluationAreas}</td>
                <td className="px-4 py-3">{role._count.candidates}</td>
              </tr>
            ))}
            {roles.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-slate-500" colSpan={5}>
                  No roles found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <Link
            aria-disabled={page <= 1}
            className="rounded-md border border-slate-300 px-3 py-2 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            href={`/coordinator/roles?page=${page - 1}${status ? `&status=${status}` : ""}`}
          >
            Previous
          </Link>
          <Link
            aria-disabled={page >= totalPages}
            className="rounded-md border border-slate-300 px-3 py-2 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            href={`/coordinator/roles?page=${page + 1}${status ? `&status=${status}` : ""}`}
          >
            Next
          </Link>
        </div>
      </div>
    </main>
  );
}
