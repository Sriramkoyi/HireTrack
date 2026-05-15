import { logoutAction } from "@/app/auth/actions";
import { requireInterviewerUser } from "@/lib/auth";

export default async function InterviewerDashboardPage() {
  const user = await requireInterviewerUser();

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Interviewer dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            Signed in as {user.name}. Assigned interviews and feedback tasks will live here.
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
    </main>
  );
}
