import Link from "next/link";
import { notFound } from "next/navigation";
import {
  submitFeedbackAction,
  updateFeedbackAction
} from "@/app/interviewer/interviews/actions";
import { requireInterviewerUser } from "@/lib/auth";
import { recommendations } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireAssignedInterviewer } from "@/lib/permissions";

type InterviewDetailPageProps = {
  params: Promise<{
    interviewId: string;
  }>;
  searchParams?: Promise<{
    error?: string;
    submitted?: string;
    edited?: string;
  }>;
};

function recommendationLabel(value: string) {
  return value.replace(/([a-z])([A-Z])/g, "$1 $2");
}

export default async function InterviewDetailPage({
  params,
  searchParams
}: InterviewDetailPageProps) {
  const user = await requireInterviewerUser();
  const { interviewId } = await params;
  const query = await searchParams;

  const interview = await prisma.interview.findUnique({
    where: { id: interviewId },
    include: {
      round: true,
      candidate: {
        include: {
          role: {
            include: {
              evaluationAreas: {
                orderBy: { name: "asc" }
              }
            }
          }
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
  });

  if (!interview) {
    notFound();
  }

  requireAssignedInterviewer(user, interview);

  const canSubmit =
    interview.status === "Scheduled" &&
    !interview.feedback &&
    interview.scheduledAt.getTime() <= Date.now();
  const canEdit =
    Boolean(interview.feedback) &&
    interview.candidate.status === "Active" &&
    interview.candidate.currentRoundId === interview.roundId;
  const isFuture = interview.scheduledAt.getTime() > Date.now();
  const submitFeedbackForInterview = submitFeedbackAction.bind(null, interview.id);
  const updateFeedbackForInterview = updateFeedbackAction.bind(null, interview.id);
  const existingRatings = new Map(
    interview.feedback?.ratings.map((rating) => [
      rating.evaluationAreaId,
      rating.rating === null ? "Not assessed" : String(rating.rating)
    ]) ?? []
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-8">
      <Link className="text-sm font-medium text-blue-700" href="/interviewer">
        Back to dashboard
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{interview.candidate.role.title}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950">
            {interview.candidate.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {interview.round.name} |{" "}
            {new Intl.DateTimeFormat("en", {
              dateStyle: "medium",
              timeStyle: "short"
            }).format(interview.scheduledAt)}
          </p>
        </div>
        <span className="rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
          {interview.status}
        </span>
      </div>

      {query?.error ? (
        <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {query.error}
        </div>
      ) : null}

      {query?.submitted ? (
        <div className="mt-5 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Feedback submitted successfully.
        </div>
      ) : null}

      {query?.edited ? (
        <div className="mt-5 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
          Feedback updated successfully.
        </div>
      ) : null}

      {isFuture ? (
        <div className="mt-5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Feedback can be submitted only after the scheduled interview time has passed.
        </div>
      ) : null}

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-950">Role rubric</h2>
        <div className="mt-4 divide-y divide-slate-200">
          {interview.candidate.role.evaluationAreas.map((area) => (
            <div className="py-3" key={area.id}>
              <p className="font-medium text-slate-950">{area.name}</p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {area.rubric || "No rubric guidance provided."}
              </p>
            </div>
          ))}
          {interview.candidate.role.evaluationAreas.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">
              No evaluation areas have been defined for this role.
            </p>
          ) : null}
        </div>
      </section>

      {interview.feedback ? (
        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">Submitted feedback</h2>
              <p className="mt-1 text-sm text-slate-600">
                {canEdit
                  ? "You can edit this feedback while the candidate remains active on this round."
                  : "This feedback is read-only because the candidate has moved on or is no longer active."}
              </p>
            </div>
          </div>
          <p className="mt-3 text-sm font-medium text-slate-900">
            Recommendation: {recommendationLabel(interview.feedback.recommendation)}
          </p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {interview.feedback.comments || "No overall comments provided."}
          </p>
          <div className="mt-5 divide-y divide-slate-200 rounded-md border border-slate-200">
            {interview.feedback.ratings.map((rating) => (
              <div className="flex items-center justify-between gap-4 px-4 py-3" key={rating.id}>
                <span className="text-sm font-medium text-slate-800">
                  {rating.evaluationArea.name}
                </span>
                <span className="text-sm text-slate-600">{rating.rating ?? "Not assessed"}</span>
              </div>
            ))}
          </div>
          {canEdit ? (
            <form action={updateFeedbackForInterview} className="mt-6 space-y-5 border-t border-slate-200 pt-5">
              <h3 className="text-base font-semibold text-slate-950">Edit feedback</h3>
              <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
                {interview.candidate.role.evaluationAreas.map((area) => (
                  <div className="grid gap-3 px-4 py-4 md:grid-cols-[1fr_180px]" key={area.id}>
                    <div>
                      <p className="font-medium text-slate-950">{area.name}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-600">
                        {area.rubric || "No rubric guidance provided."}
                      </p>
                    </div>
                    <label className="text-sm font-medium text-slate-800">
                      Rating
                      <select
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                        defaultValue={existingRatings.get(area.id) ?? "Not assessed"}
                        name={`rating-${area.id}`}
                        required
                      >
                        <option value="Not assessed">Not assessed</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4</option>
                        <option value="5">5</option>
                      </select>
                    </label>
                  </div>
                ))}
              </div>

              <label className="block text-sm font-medium text-slate-800">
                Overall recommendation
                <select
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                  defaultValue={interview.feedback.recommendation}
                  name="recommendation"
                  required
                >
                  {recommendations.map((recommendation) => (
                    <option key={recommendation} value={recommendation}>
                      {recommendationLabel(recommendation)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-slate-800">
                Overall comments
                <textarea
                  className="mt-1 min-h-28 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                  defaultValue={interview.feedback.comments}
                  name="comments"
                />
              </label>

              <button
                className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white"
                type="submit"
              >
                Save feedback changes
              </button>
            </form>
          ) : null}
        </section>
      ) : (
        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-950">Submit feedback</h2>
          <form action={submitFeedbackForInterview} className="mt-5 space-y-5">
            <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
              {interview.candidate.role.evaluationAreas.map((area) => (
                <div className="grid gap-3 px-4 py-4 md:grid-cols-[1fr_180px]" key={area.id}>
                  <div>
                    <p className="font-medium text-slate-950">{area.name}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {area.rubric || "No rubric guidance provided."}
                    </p>
                  </div>
                  <label className="text-sm font-medium text-slate-800">
                    Rating
                    <select
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                      disabled={!canSubmit}
                      name={`rating-${area.id}`}
                      required
                    >
                      <option value="">Choose</option>
                      <option value="Not assessed">Not assessed</option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5">5</option>
                    </select>
                  </label>
                </div>
              ))}
            </div>

            <label className="block text-sm font-medium text-slate-800">
              Overall recommendation
              <select
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600"
                disabled={!canSubmit}
                name="recommendation"
                required
              >
                <option value="">Choose recommendation</option>
                {recommendations.map((recommendation) => (
                  <option key={recommendation} value={recommendation}>
                    {recommendationLabel(recommendation)}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium text-slate-800">
              Overall comments
              <textarea
                className="mt-1 min-h-28 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600"
                disabled={!canSubmit}
                name="comments"
              />
            </label>

            <button
              className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canSubmit}
              type="submit"
            >
              Submit feedback
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
