import Link from "next/link";
import { registerAction } from "@/app/auth/actions";

type RegisterPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const error = params?.error;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-10">
      <Link className="mb-6 text-center text-xl font-semibold text-slate-950" href="/">
        HireTrack
      </Link>
      <div className="rounded-lg border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/70">
        <h1 className="text-2xl font-semibold text-slate-950">Create account</h1>
        <p className="mt-2 text-sm text-slate-600">
          Choose coordinator, interviewer, or both depending on how you will use HireTrack.
        </p>

        {error ? (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <form action={registerAction} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-800">
            Name
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600"
              name="name"
              required
            />
          </label>
          <label className="block text-sm font-medium text-slate-800">
            Email
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600"
              name="email"
              type="email"
              required
            />
          </label>
          <label className="block text-sm font-medium text-slate-800">
            Password
            <input
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600"
              name="password"
              type="password"
              minLength={8}
              required
            />
          </label>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-800">System roles</legend>
            <label className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700">
              <input className="h-4 w-4" name="isCoordinator" type="checkbox" />
              Coordinator
            </label>
            <label className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700">
              <input className="h-4 w-4" name="isInterviewer" type="checkbox" />
              Interviewer
            </label>
          </fieldset>

          <button
            className="w-full rounded-md bg-blue-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm shadow-blue-700/20"
            type="submit"
          >
            Create account
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-600">
          Already have an account?{" "}
          <Link className="font-medium text-blue-700" href="/login">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
