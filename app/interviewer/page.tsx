import { logoutAction } from "@/app/auth/actions";
import { requireInterviewerUser } from "@/lib/auth";
import { defaultPageSize } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

type InterviewerDashboardPageProps = {
  searchParams?: Promise<{
    status?: "Scheduled" | "Completed" | "Cancelled";
    sort?: "asc" | "desc";
    page?: string;
  }>;
};

export default async function InterviewerDashboardPage({
  searchParams
}: InterviewerDashboardPageProps) {
  const user = await requireInterviewerUser();
  const params = await searchParams;
  const page = Math.max(Number(params?.page ?? "1"), 1);
  const status = params?.status;
  const sort = params?.sort ?? "asc";

  const where = {
    interviewerId: user.id,
    ...(status ? { status } : {})
  };

  const [interviews, total] = await Promise.all([
    prisma.interview.findMany({
      where,
      orderBy: { scheduledAt: sort },
      skip: (page - 1) * defaultPageSize,
      take: defaultPageSize,
      include: {
        candidate: {
          include: {
            role: true
          }
        },
        round: true,
        feedback: true
      }
    }),
    prisma.interview.count({ where })
  ]);

  const totalPages = Math.max(Math.ceil(total / defaultPageSize), 1);
  const querySuffix = `${status ? `&status=${status}` : ""}&sort=${sort}`;

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-blue-700">Interviewer workspace</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-950">Assigned interviews</h1>
            <p className="mt-2 text-sm text-slate-600">
              Signed in as {user.name}. Review your assigned interviews and submit feedback.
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

      <form className="mt-6 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium text-slate-800">
          Status
          <select
            className="mt-1 block rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            defaultValue={status ?? ""}
            name="status"
          >
            <option value="">All</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-800">
          Sort
          <select
            className="mt-1 block rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            defaultValue={sort}
            name="sort"
          >
            <option value="asc">Oldest first</option>
            <option value="desc">Newest first</option>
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
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Candidate</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Round</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Feedback</th>
            </tr>
          </thead>
          <tbody>
            {interviews.map((interview) => (
              <tr className="border-t border-slate-200" key={interview.id}>
                <td className="px-4 py-3">
                  {new Intl.DateTimeFormat("en", {
                    dateStyle: "medium",
                    timeStyle: "short"
                  }).format(interview.scheduledAt)}
                </td>
                <td className="px-4 py-3">
                  <Link
                    className="font-medium text-blue-700"
                    href={`/interviewer/interviews/${interview.id}`}
                  >
                    {interview.candidate.name}
                  </Link>
                </td>
                <td className="px-4 py-3">{interview.candidate.role.title}</td>
                <td className="px-4 py-3">{interview.round.name}</td>
                <td className="px-4 py-3">{interview.status}</td>
                <td className="px-4 py-3">
                  {interview.feedback ? "Submitted" : "Awaiting feedback"}
                </td>
              </tr>
            ))}
            {interviews.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-center text-slate-500" colSpan={6}>
                  No assigned interviews found.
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
          <a
            aria-disabled={page <= 1}
            className="rounded-md border border-slate-300 px-3 py-2 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            href={`/interviewer?page=${page - 1}${querySuffix}`}
          >
            Previous
          </a>
          <a
            aria-disabled={page >= totalPages}
            className="rounded-md border border-slate-300 px-3 py-2 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            href={`/interviewer?page=${page + 1}${querySuffix}`}
          >
            Next
          </a>
        </div>
      </div>
    </main>
  );
}
