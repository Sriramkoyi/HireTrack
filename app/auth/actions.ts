"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { createSession, destroySession, getDefaultDashboardPath } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validations";

function redirectWithError(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function registerAction(formData: FormData) {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    isCoordinator: formData.get("isCoordinator") === "on",
    isInterviewer: formData.get("isInterviewer") === "on"
  });

  if (!parsed.success) {
    redirectWithError("/register", parsed.error.issues[0]?.message ?? "Invalid registration.");
  }

  const email = parsed.data.email.toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    redirectWithError("/register", "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email,
      passwordHash,
      isCoordinator: parsed.data.isCoordinator,
      isInterviewer: parsed.data.isInterviewer
    }
  });

  await createSession(user.id);
  redirect(getDefaultDashboardPath(user));
}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirectWithError("/login", "Email and password are required.");
  }

  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    redirectWithError("/login", "Invalid email or password.");
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    redirectWithError("/login", "Invalid email or password.");
  }

  await createSession(user.id);
  redirect(getDefaultDashboardPath(user));
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
