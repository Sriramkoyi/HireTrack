import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCoordinatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRoleCoordinator } from "@/lib/permissions";

type CandidateDetailPageProps = {
  params: Promise<{
    candidateId: string;
  }>;
};

export default async function CandidateDetailPage({ params }: CandidateDetailPageProps) {
  const user = await requireCoordinatorUser();
  const { candidateId } = await params;

  const candidate = await prisma.candidate.findUnique({
    where: { id: candidateId },
    include: {
      role: {
        include: {
          rounds: {
            orderBy: { order: "asc" }
          }
        }
      },
      currentRound: true,
      interviews: {
        orderBy: { scheduledAt: "asc" },
        include: {
          round: true,
          interviewer: {
            select: {
              name: true,
              email: true
            }
          },
          feedback: {
            include: {
              ratings: {
                include: {
                  evaluationArea: true
                }
              }
            }
          }
        }
      }
    }
  });

  if (!candidate) {
    notFound();
  }

  requireRoleCoordinator(user, candidate.role);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8">
      <Link
        className="text-sm font-medium text-blue-700"
        href={`/coordinator/roles/${candidate.roleId}`}
      >
        Back to role
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{candidate.role.title}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950">{candidate.name}</h1>
          <p className="mt-2 text-sm text-slate-600">
            {candidate.email || "No email provided"} | Current stage: {candidate.currentRound.name}
          </p>
        </div>
        <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
          {candidate.status}
        </div>
      </div>

      {candidate.notes ? (
        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-950">Notes</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {candidate.notes}
          </p>
        </section>
      ) : null}

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-950">Pipeline</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {candidate.role.rounds.map((round) => {
            const isCurrent = round.id === candidate.currentRoundId;

            return (
              <div
                className={`rounded-md border p-4 ${
                  isCurrent ? "border-blue-300 bg-blue-50" : "border-slate-200 bg-white"
                }`}
                key={round.id}
              >
                <p className="text-sm font-medium text-slate-950">
                  {round.order}. {round.name}
                </p>
                <p className="mt-1 text-xs text-slate-600">{round.durationMinutes} minutes</p>
                {isCurrent ? (
                  <p className="mt-3 text-xs font-medium text-blue-700">Current stage</p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Interviews and feedback</h2>
            <p className="mt-1 text-sm text-slate-600">
              Scheduling and feedback submission will be wired in the next steps.
            </p>
          </div>
        </div>

        <div className="mt-5 divide-y divide-slate-200">
          {candidate.interviews.map((interview) => (
            <div className="py-4" key={interview.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-950">{interview.round.name}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {new Intl.DateTimeFormat("en", {
                      dateStyle: "medium",
                      timeStyle: "short"
                    }).format(interview.scheduledAt)}{" "}
                    with {interview.interviewer.name}
                  </p>
                </div>
                <span className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-700">
                  {interview.status}
                </span>
              </div>
              {interview.feedback ? (
                <div className="mt-3 rounded-md bg-slate-50 p-3 text-sm text-slate-700">
                  <p className="font-medium">Recommendation: {interview.feedback.recommendation}</p>
                  <p className="mt-2 whitespace-pre-wrap">{interview.feedback.comments}</p>
                </div>
              ) : null}
            </div>
          ))}
          {candidate.interviews.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">No interviews scheduled yet.</p>
          ) : null}
        </div>
      </section>
    </main>
  );
}
