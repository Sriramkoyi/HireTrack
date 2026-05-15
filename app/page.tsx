import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-6 py-10">
      <nav className="absolute left-0 right-0 top-0 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link className="text-lg font-semibold text-slate-950" href="/">
          HireTrack
        </Link>
        <div className="flex items-center gap-2">
          <Link className="rounded-md px-3 py-2 text-sm font-medium text-slate-700" href="/login">
            Sign in
          </Link>
          <Link
            className="rounded-md bg-slate-950 px-3 py-2 text-sm font-medium text-white shadow-sm"
            href="/register"
          >
            Create account
          </Link>
        </div>
      </nav>

      <div className="grid items-center gap-10 lg:grid-cols-[1fr_420px]">
        <section className="space-y-6">
          <div className="inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
            Structured hiring without loose ends
          </div>
          <h1 className="max-w-3xl text-5xl font-semibold tracking-normal text-slate-950">
            Run every interview loop from role setup to final decision.
          </h1>
          <p className="max-w-2xl text-lg leading-8 text-slate-700">
            Coordinators define role-specific rounds and rubrics, interviewers submit structured
            feedback, and candidate decisions stay tied to the actual signal.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              className="rounded-md bg-blue-700 px-5 py-3 text-sm font-medium text-white shadow-sm shadow-blue-700/20"
              href="/login"
            >
              Sign in
            </Link>
            <Link
              className="rounded-md border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-900 shadow-sm"
              href="/register"
            >
              Create account
            </Link>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/70">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <p className="text-sm font-semibold text-slate-950">Senior Backend Engineer</p>
              <p className="mt-1 text-xs text-slate-500">Open role · 4 active candidates</p>
            </div>
            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
              Live loop
            </span>
          </div>
          <div className="mt-5 space-y-3">
            {["Screening", "Technical", "Behavioral"].map((round, index) => (
              <div className="rounded-md border border-slate-200 p-4" key={round}>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-900">
                    {index + 1}. {round}
                  </p>
                  <span className="text-xs text-slate-500">{index === 1 ? "Current" : "Ready"}</span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-slate-100">
                  <div
                    className="h-2 rounded-full bg-blue-600"
                    style={{ width: `${index === 0 ? 100 : index === 1 ? 62 : 18}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-md bg-slate-50 p-3">
              <p className="text-lg font-semibold text-slate-950">12</p>
              <p className="text-xs text-slate-500">Interviews</p>
            </div>
            <div className="rounded-md bg-slate-50 p-3">
              <p className="text-lg font-semibold text-slate-950">8</p>
              <p className="text-xs text-slate-500">Feedback</p>
            </div>
            <div className="rounded-md bg-slate-50 p-3">
              <p className="text-lg font-semibold text-slate-950">3</p>
              <p className="text-xs text-slate-500">Rounds</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
