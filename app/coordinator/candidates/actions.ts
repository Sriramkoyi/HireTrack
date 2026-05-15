"use server";

import { CandidateStatus, InterviewStatus, RoleStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCoordinatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRoleCoordinator } from "@/lib/permissions";
import { candidateSchema } from "@/lib/validations";

function redirectWithError(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function addCandidateAction(roleId: string, formData: FormData) {
  const user = await requireCoordinatorUser();
  const role = await prisma.jobRole.findUniqueOrThrow({
    where: { id: roleId },
    include: {
      rounds: {
        orderBy: { order: "asc" },
        take: 1
      }
    }
  });

  requireRoleCoordinator(user, role);

  if (role.status !== RoleStatus.Open) {
    redirectWithError(`/coordinator/roles/${roleId}`, "Candidates can only be added to open roles.");
  }

  const firstRound = role.rounds[0];

  if (!firstRound) {
    redirectWithError(
      `/coordinator/roles/${roleId}`,
      "Add at least one interview round before adding candidates."
    );
  }

  const parsed = candidateSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email") ?? "",
    notes: formData.get("notes") ?? ""
  });

  if (!parsed.success) {
    redirectWithError(
      `/coordinator/roles/${roleId}`,
      parsed.error.issues[0]?.message ?? "Invalid candidate."
    );
  }

  const candidate = await prisma.candidate.create({
    data: {
      roleId,
      name: parsed.data.name,
      email: parsed.data.email || null,
      notes: parsed.data.notes || null,
      currentRoundId: firstRound.id
    }
  });

  revalidatePath(`/coordinator/roles/${roleId}`);
  redirect(`/coordinator/candidates/${candidate.id}`);
}

export async function advanceCandidateAction(candidateId: string) {
  const user = await requireCoordinatorUser();
  const detailPath = `/coordinator/candidates/${candidateId}`;

  const candidate = await prisma.candidate.findUniqueOrThrow({
    where: { id: candidateId },
    include: {
      role: {
        include: {
          rounds: {
            orderBy: { order: "asc" }
          }
        }
      },
      currentRound: true
    }
  });

  requireRoleCoordinator(user, candidate.role);

  if (candidate.status !== CandidateStatus.Active) {
    redirectWithError(detailPath, "Only active candidates can be advanced.");
  }

  const completedCurrentRoundFeedback = await prisma.interview.count({
    where: {
      candidateId: candidate.id,
      roundId: candidate.currentRoundId,
      status: InterviewStatus.Completed,
      feedback: {
        isNot: null
      }
    }
  });

  if (completedCurrentRoundFeedback === 0) {
    redirectWithError(
      detailPath,
      "Candidate can advance only after completed feedback exists for the current round."
    );
  }

  const nextRound = candidate.role.rounds.find(
    (round) => round.order > candidate.currentRound.order
  );

  if (!nextRound) {
    redirectWithError(
      detailPath,
      "There is no next round. Mark the candidate as Hired, Rejected, or Withdrawn instead."
    );
  }

  await prisma.$transaction([
    prisma.candidate.update({
      where: { id: candidate.id },
      data: { currentRoundId: nextRound.id }
    }),
    prisma.interview.updateMany({
      where: {
        candidateId: candidate.id,
        roundId: candidate.currentRoundId,
        status: InterviewStatus.Scheduled
      },
      data: { status: InterviewStatus.Cancelled }
    })
  ]);

  revalidatePath(detailPath);
  redirect(`${detailPath}?advanced=1`);
}

export async function setCandidateTerminalStatusAction(
  candidateId: string,
  status: CandidateStatus
) {
  const user = await requireCoordinatorUser();
  const detailPath = `/coordinator/candidates/${candidateId}`;

  if (
    status !== CandidateStatus.Hired &&
    status !== CandidateStatus.Rejected &&
    status !== CandidateStatus.Withdrawn
  ) {
    redirectWithError(detailPath, "Candidate can only be marked Hired, Rejected, or Withdrawn.");
  }

  const candidate = await prisma.candidate.findUniqueOrThrow({
    where: { id: candidateId },
    include: { role: true }
  });

  requireRoleCoordinator(user, candidate.role);

  if (candidate.status !== CandidateStatus.Active) {
    redirectWithError(detailPath, "This candidate is already in a terminal status.");
  }

  await prisma.$transaction([
    prisma.candidate.update({
      where: { id: candidate.id },
      data: { status }
    }),
    prisma.interview.updateMany({
      where: {
        candidateId: candidate.id,
        status: InterviewStatus.Scheduled
      },
      data: { status: InterviewStatus.Cancelled }
    })
  ]);

  revalidatePath(detailPath);
  redirect(`${detailPath}?decision=${status}`);
}
