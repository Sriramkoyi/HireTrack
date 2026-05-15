import Link from "next/link";
import { notFound } from "next/navigation";
import { RoleStatus } from "@prisma/client";
import { addCandidateAction } from "@/app/coordinator/candidates/actions";
import {
  addEvaluationAreaAction,
  addRoundAction,
  updateRoleStatusAction
} from "@/app/coordinator/roles/actions";
import { requireCoordinatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRoleCoordinator } from "@/lib/permissions";
import { roleHasSubmittedFeedback } from "@/lib/role-locks";

type RoleDetailPageProps = {
  params: Promise<{
    roleId: string;
  }>;
  searchParams?: Promise<{
    error?: string;
    statusUpdated?: string;
  }>;
};

export default async function RoleDetailPage({
  params,
  searchParams
}: RoleDetailPageProps) {
  const user = await requireCoordinatorUser();
  const { roleId } = await params;
  const query = await searchParams;

  const role = await prisma.jobRole.findUnique({
    where: { id: roleId },
    include: {
      rounds: {
        orderBy: { order: "asc" }
      },
      evaluationAreas: {
        orderBy: { name: "asc" }
      },
      candidates: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          currentRound: true
        }
      },
      _count: {
        select: { candidates: true }
      }
    }
  });

  if (!role) {
    notFound();
  }

  requireRoleCoordinator(user, role);
  const isLocked = await roleHasSubmittedFeedback(role.id);
  const addRoundForRole = addRoundAction.bind(null, role.id);
  const addEvaluationAreaForRole = addEvaluationAreaAction.bind(null, role.id);
  const addCandidateForRole = addCandidateAction.bind(null, role.id);
  const closeRole = updateRoleStatusAction.bind(null, role.id, RoleStatus.Closed);
  const reopenRole = updateRoleStatusAction.bind(null, role.id, RoleStatus.Open);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8">
      <Link className="text-sm font-medium text-blue-700" href="/coordinator/roles">
        Back to roles
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{role.status}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950">{role.title}</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            {role.description || "No description provided."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
            {role._count.candidates} candidates
          </div>
          {role.status === "Open" ? (
            <form action={closeRole}>
              <button
                className="rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800"
                type="submit"
              >
                Close role
              </button>
            </form>
          ) : (
            <form action={reopenRole}>
              <button
                className="rounded-md bg-blue-700 px-4 py-3 text-sm font-medium text-white"
                type="submit"
              >
                Reopen role
              </button>
            </form>
          )}
        </div>
      </div>

      {query?.error ? (
        <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {query.error}
        </div>
      ) : null}

      {query?.statusUpdated ? (
        <div className="mt-5 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Role status updated to {query.statusUpdated}.
        </div>
      ) : null}

      {isLocked ? (
        <div className="mt-5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Rounds and evaluation areas are locked because feedback has already been submitted for
          this role.
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Interview rounds</h2>
              <p className="mt-1 text-sm text-slate-600">
                Positive, unique order values define the candidate progression.
              </p>
            </div>
          </div>

          <div className="mt-5 divide-y divide-slate-200">
            {role.rounds.map((round) => (
              <div className="flex items-center justify-between gap-4 py-3" key={round.id}>
                <div>
                  <p className="font-medium text-slate-950">
                    {round.order}. {round.name}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{round.durationMinutes} minutes</p>
                </div>
              </div>
            ))}
            {role.rounds.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">No rounds yet.</p>
            ) : null}
          </div>

          {!isLocked ? (
            <form action={addRoundForRole} className="mt-5 grid gap-3 border-t border-slate-200 pt-5">
              <label className="text-sm font-medium text-slate-800">
                Round name
                <input
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  name="name"
                  placeholder="Technical"
                  required
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-800">
                  Order
                  <input
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                    min={1}
                    name="order"
                    required
                    type="number"
                  />
                </label>
                <label className="text-sm font-medium text-slate-800">
                  Duration
                  <input
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                    min={1}
                    name="durationMinutes"
                    required
                    type="number"
                  />
                </label>
              </div>
              <button
                className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white"
                type="submit"
              >
                Add round
              </button>
            </form>
          ) : null}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-950">Evaluation areas</h2>
          <p className="mt-1 text-sm text-slate-600">
            These role-scoped areas are used on every feedback form for this role.
          </p>

          <div className="mt-5 divide-y divide-slate-200">
            {role.evaluationAreas.map((area) => (
              <div className="py-3" key={area.id}>
                <p className="font-medium text-slate-950">{area.name}</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {area.rubric || "No rubric guidance provided."}
                </p>
              </div>
            ))}
            {role.evaluationAreas.length === 0 ? (
              <p className="py-6 text-sm text-slate-500">No evaluation areas yet.</p>
            ) : null}
          </div>

          {!isLocked ? (
            <form
              action={addEvaluationAreaForRole}
              className="mt-5 grid gap-3 border-t border-slate-200 pt-5"
            >
              <label className="text-sm font-medium text-slate-800">
                Area name
                <input
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  name="name"
                  placeholder="System design"
                  required
                />
              </label>
              <label className="text-sm font-medium text-slate-800">
                Rubric guidance
                <textarea
                  className="mt-1 min-h-24 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  name="rubric"
                  placeholder="What should interviewers look for?"
                />
              </label>
              <button
                className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white"
                type="submit"
              >
                Add evaluation area
              </button>
            </form>
          ) : null}
        </section>
      </div>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Candidates</h2>
            <p className="mt-1 text-sm text-slate-600">
              Candidates start at the first round and move through this role's pipeline.
            </p>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-md border border-slate-200">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Candidate</th>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {role.candidates.map((candidate) => (
                <tr className="border-t border-slate-200" key={candidate.id}>
                  <td className="px-4 py-3">
                    <Link
                      className="font-medium text-blue-700"
                      href={`/coordinator/candidates/${candidate.id}`}
                    >
                      {candidate.name}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">
                      {candidate.email || "No email provided"}
                    </p>
                  </td>
                  <td className="px-4 py-3">{candidate.currentRound.name}</td>
                  <td className="px-4 py-3">{candidate.status}</td>
                  <td className="px-4 py-3">
                    {new Intl.DateTimeFormat("en", {
                      dateStyle: "medium"
                    }).format(candidate.createdAt)}
                  </td>
                </tr>
              ))}
              {role.candidates.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center text-slate-500" colSpan={4}>
                    No candidates yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {role.status === "Open" ? (
          <form action={addCandidateForRole} className="mt-5 grid gap-3 border-t border-slate-200 pt-5">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="text-sm font-medium text-slate-800">
                Candidate name
                <input
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  name="name"
                  required
                />
              </label>
              <label className="text-sm font-medium text-slate-800">
                Email
                <input
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  name="email"
                  type="email"
                />
              </label>
            </div>
            <label className="text-sm font-medium text-slate-800">
              Notes
              <textarea
                className="mt-1 min-h-20 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                name="notes"
                placeholder="Resume link, sourcing notes, or context for the loop"
              />
            </label>
            <button
              className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white"
              type="submit"
            >
              Add candidate
            </button>
          </form>
        ) : (
          <p className="mt-5 border-t border-slate-200 pt-5 text-sm text-slate-600">
            Candidates can only be added while the role is open.
          </p>
        )}
      </section>
    </main>
  );
}
