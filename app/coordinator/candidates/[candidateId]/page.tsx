import Link from "next/link";
import { notFound } from "next/navigation";
import { CandidateStatus } from "@prisma/client";
import {
  advanceCandidateAction,
  setCandidateTerminalStatusAction
} from "@/app/coordinator/candidates/actions";
import {
  cancelInterviewAction,
  scheduleInterviewAction
} from "@/app/coordinator/interviews/actions";
import { requireCoordinatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRoleCoordinator } from "@/lib/permissions";

type CandidateDetailPageProps = {
  params: Promise<{
    candidateId: string;
  }>;
  searchParams?: Promise<{
    error?: string;
    warning?: string;
    scheduled?: string;
    advanced?: string;
    decision?: string;
  }>;
};

export default async function CandidateDetailPage({
  params,
  searchParams
}: CandidateDetailPageProps) {
  const user = await requireCoordinatorUser();
  const { candidateId } = await params;
  const query = await searchParams;

  const [candidate, interviewers] = await Promise.all([
    prisma.candidate.findUnique({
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
    }),
    prisma.user.findMany({
      where: { isInterviewer: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true
      }
    })
  ]);

  if (!candidate) {
    notFound();
  }

  requireRoleCoordinator(user, candidate.role);
  const scheduleInterviewForCandidate = scheduleInterviewAction.bind(null, candidate.id);
  const advanceCandidate = advanceCandidateAction.bind(null, candidate.id);
  const markHired = setCandidateTerminalStatusAction.bind(
    null,
    candidate.id,
    CandidateStatus.Hired
  );
  const markRejected = setCandidateTerminalStatusAction.bind(
    null,
    candidate.id,
    CandidateStatus.Rejected
  );
  const markWithdrawn = setCandidateTerminalStatusAction.bind(
    null,
    candidate.id,
    CandidateStatus.Withdrawn
  );
  const completedCurrentRoundFeedback = candidate.interviews.filter(
    (interview) =>
      interview.roundId === candidate.currentRoundId &&
      interview.status === "Completed" &&
      interview.feedback
  ).length;
  const nextRound = candidate.role.rounds.find(
    (round) => round.order > candidate.currentRound.order
  );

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

      {query?.error ? (
        <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {query.error}
        </div>
      ) : null}

      {query?.warning ? (
        <div className="mt-5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {query.warning}
        </div>
      ) : null}

      {query?.scheduled ? (
        <div className="mt-5 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Interview scheduled successfully.
        </div>
      ) : null}

      {query?.advanced ? (
        <div className="mt-5 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Candidate advanced to the next round.
        </div>
      ) : null}

      {query?.decision ? (
        <div className="mt-5 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Candidate marked {query.decision}. Remaining scheduled interviews were cancelled.
        </div>
      ) : null}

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
        <h2 className="text-lg font-semibold text-slate-950">Decision controls</h2>
        <p className="mt-1 text-sm text-slate-600">
          Advance requires at least one completed feedback entry for the current round.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {candidate.status === "Active" ? (
            <>
              <form action={advanceCandidate}>
                <button
                  className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={completedCurrentRoundFeedback === 0 || !nextRound}
                  type="submit"
                >
                  Advance to next round
                </button>
              </form>
              <form action={markHired}>
                <button
                  className="rounded-md border border-green-300 px-4 py-2 text-sm font-medium text-green-700"
                  type="submit"
                >
                  Mark hired
                </button>
              </form>
              <form action={markRejected}>
                <button
                  className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700"
                  type="submit"
                >
                  Reject
                </button>
              </form>
              <form action={markWithdrawn}>
                <button
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                  type="submit"
                >
                  Mark withdrawn
                </button>
              </form>
            </>
          ) : (
            <p className="text-sm text-slate-600">
              This candidate is terminal. No further pipeline decisions are available.
            </p>
          )}
        </div>
        {candidate.status === "Active" && completedCurrentRoundFeedback === 0 ? (
          <p className="mt-3 text-sm text-amber-700">
            Complete feedback for {candidate.currentRound.name} before advancing.
          </p>
        ) : null}
        {candidate.status === "Active" && completedCurrentRoundFeedback > 0 && !nextRound ? (
          <p className="mt-3 text-sm text-amber-700">
            This is the final round. Use a terminal decision instead of advancing.
          </p>
        ) : null}
      </section>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Interviews and feedback</h2>
            <p className="mt-1 text-sm text-slate-600">
              Schedule interviews for the candidate's current round and review feedback as it comes in.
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
              {interview.status === "Scheduled" && !interview.feedback ? (
                <form action={cancelInterviewAction.bind(null, interview.id)} className="mt-3">
                  <button
                    className="rounded-md border border-red-200 px-3 py-2 text-xs font-medium text-red-700"
                    type="submit"
                  >
                    Cancel interview
                  </button>
                </form>
              ) : null}
              {interview.feedback ? (
                <div className="mt-3 rounded-md bg-slate-50 p-3 text-sm text-slate-700">
                  <p className="font-medium">Recommendation: {interview.feedback.recommendation}</p>
                  <p className="mt-2 whitespace-pre-wrap">{interview.feedback.comments}</p>
                  <div className="mt-3 grid gap-2 md:grid-cols-2">
                    {interview.feedback.ratings.map((rating) => (
                      <div
                        className="rounded-md border border-slate-200 bg-white px-3 py-2"
                        key={rating.id}
                      >
                        <p className="text-xs font-medium text-slate-500">
                          {rating.evaluationArea.name}
                        </p>
                        <p className="mt-1 text-sm text-slate-800">
                          {rating.rating ?? "Not assessed"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ))}
          {candidate.interviews.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">No interviews scheduled yet.</p>
          ) : null}
        </div>

        {candidate.status === "Active" ? (
          <form
            action={scheduleInterviewForCandidate}
            className="mt-5 grid gap-3 border-t border-slate-200 pt-5"
          >
            <h3 className="text-base font-semibold text-slate-950">
              Schedule current round interview
            </h3>
            <p className="text-sm text-slate-600">
              This will schedule the interview for {candidate.currentRound.name}.
            </p>
            <div className="grid gap-3 md:grid-cols-3">
              <label className="text-sm font-medium text-slate-800">
                Date and time
                <input
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  name="scheduledAt"
                  required
                  type="datetime-local"
                />
              </label>
              <label className="text-sm font-medium text-slate-800">
                Duration
                <input
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  defaultValue={candidate.currentRound.durationMinutes}
                  min={1}
                  name="durationMinutes"
                  required
                  type="number"
                />
              </label>
              <label className="text-sm font-medium text-slate-800">
                Interviewer
                <select
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                  name="interviewerId"
                  required
                >
                  <option value="">Select interviewer</option>
                  {interviewers.map((interviewer) => (
                    <option key={interviewer.id} value={interviewer.id}>
                      {interviewer.name} ({interviewer.email})
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              className="w-fit rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white"
              type="submit"
            >
              Schedule interview
            </button>
          </form>
        ) : (
          <p className="mt-5 border-t border-slate-200 pt-5 text-sm text-slate-600">
            This candidate is no longer active, so new interviews cannot be scheduled.
          </p>
        )}
      </section>
    </main>
  );
}
