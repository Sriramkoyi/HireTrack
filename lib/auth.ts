import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

const sessionCookieName = "hiretrack_session";
const sessionLengthMs = 1000 * 60 * 60 * 24 * 7;

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createSessionToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export async function createSession(userId: string) {
  const token = createSessionToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + sessionLengthMs);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt
    }
  });

  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    path: "/"
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;

  if (token) {
    await prisma.session.deleteMany({
      where: { tokenHash: hashToken(token) }
    });
  }

  cookieStore.delete(sessionCookieName);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;

  if (!token) {
    return null;
  }

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true }
  });

  if (!session || session.expiresAt.getTime() <= Date.now()) {
    await destroySession();
    return null;
  }

  return session.user;
}

export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireCoordinatorUser() {
  const user = await requireCurrentUser();

  if (!user.isCoordinator) {
    redirect(user.isInterviewer ? "/interviewer" : "/login");
  }

  return user;
}

export async function requireInterviewerUser() {
  const user = await requireCurrentUser();

  if (!user.isInterviewer) {
    redirect(user.isCoordinator ? "/coordinator" : "/login");
  }

  return user;
}

export function getDefaultDashboardPath(user: {
  isCoordinator: boolean;
  isInterviewer: boolean;
}) {
  if (user.isCoordinator) {
    return "/coordinator";
  }

  if (user.isInterviewer) {
    return "/interviewer";
  }

  return "/";
}
