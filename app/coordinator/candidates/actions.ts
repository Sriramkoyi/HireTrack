"use server";

import { RoleStatus } from "@prisma/client";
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
