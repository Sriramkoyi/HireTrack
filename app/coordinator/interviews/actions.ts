"use server";

import { InterviewStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCoordinatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRoleCoordinator } from "@/lib/permissions";
import {
  assertCandidateIsActive,
  assertInterviewCanBeCancelled,
  assertScheduledAtIsFuture
} from "@/lib/workflow";
import { scheduleInterviewSchema } from "@/lib/validations";

function redirectWithError(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function rangesOverlap(startA: Date, durationA: number, startB: Date, durationB: number) {
  const endA = new Date(startA.getTime() + durationA * 60_000);
  const endB = new Date(startB.getTime() + durationB * 60_000);

  return startA < endB && startB < endA;
}

export async function scheduleInterviewAction(candidateId: string, formData: FormData) {
  const user = await requireCoordinatorUser();
  const detailPath = `/coordinator/candidates/${candidateId}`;

  const candidate = await prisma.candidate.findUniqueOrThrow({
    where: { id: candidateId },
    include: {
      role: true,
      currentRound: true
    }
  });

  requireRoleCoordinator(user, candidate.role);

  try {
    assertCandidateIsActive(candidate.status);
  } catch (error) {
    redirectWithError(detailPath, error instanceof Error ? error.message : "Candidate is not active.");
  }

  const parsed = scheduleInterviewSchema.safeParse({
    scheduledAt: formData.get("scheduledAt"),
    durationMinutes: formData.get("durationMinutes"),
    interviewerId: formData.get("interviewerId")
  });

  if (!parsed.success) {
    redirectWithError(detailPath, parsed.error.issues[0]?.message ?? "Invalid interview.");
  }

  try {
    assertScheduledAtIsFuture(parsed.data.scheduledAt);
  } catch (error) {
    redirectWithError(
      detailPath,
      error instanceof Error ? error.message : "Interview date and time must be in the future."
    );
  }

  const interviewer = await prisma.user.findUnique({
    where: { id: parsed.data.interviewerId },
    select: { id: true, isInterviewer: true }
  });

  if (!interviewer?.isInterviewer) {
    redirectWithError(detailPath, "Assigned user must have interviewer permission.");
  }

  const assignedInterviews = await prisma.interview.findMany({
    where: {
      interviewerId: interviewer.id,
      status: InterviewStatus.Scheduled
    },
    select: {
      scheduledAt: true,
      durationMinutes: true
    }
  });

  const hasOverlap = assignedInterviews.some((interview) =>
    rangesOverlap(
      parsed.data.scheduledAt,
      parsed.data.durationMinutes,
      interview.scheduledAt,
      interview.durationMinutes
    )
  );

  const interview = await prisma.interview.create({
    data: {
      candidateId,
      roundId: candidate.currentRoundId,
      interviewerId: interviewer.id,
      scheduledAt: parsed.data.scheduledAt,
      durationMinutes: parsed.data.durationMinutes,
      createdById: user.id
    }
  });

  revalidatePath(detailPath);
  const warning = hasOverlap
    ? "&warning=This interviewer has another scheduled interview that overlaps this time."
    : "";

  redirect(`${detailPath}?scheduled=${interview.id}${warning}`);
}

export async function cancelInterviewAction(interviewId: string) {
  const user = await requireCoordinatorUser();
  const interview = await prisma.interview.findUniqueOrThrow({
    where: { id: interviewId },
    include: {
      feedback: true,
      candidate: {
        include: {
          role: true
        }
      }
    }
  });

  requireRoleCoordinator(user, interview.candidate.role);

  try {
    assertInterviewCanBeCancelled(interview.status, Boolean(interview.feedback));
  } catch (error) {
    redirectWithError(
      `/coordinator/candidates/${interview.candidateId}`,
      error instanceof Error ? error.message : "Interview cannot be cancelled."
    );
  }

  await prisma.interview.update({
    where: { id: interview.id },
    data: { status: InterviewStatus.Cancelled }
  });

  revalidatePath(`/coordinator/candidates/${interview.candidateId}`);
}
