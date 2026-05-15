"use server";

import { Prisma, RoleStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCoordinatorUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRoleCoordinator } from "@/lib/permissions";
import { assertRoleConfigurationIsUnlocked } from "@/lib/role-locks";
import { evaluationAreaSchema, roleSchema, roundSchema } from "@/lib/validations";

function redirectWithError(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

export async function createRoleAction(formData: FormData) {
  const user = await requireCoordinatorUser();
  const parsed = roleSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    status: formData.get("status") ?? "Open"
  });

  if (!parsed.success) {
    redirectWithError("/coordinator/roles/new", parsed.error.issues[0]?.message ?? "Invalid role.");
  }

  const role = await prisma.jobRole.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      status: parsed.data.status,
      coordinatorId: user.id
    }
  });

  redirect(`/coordinator/roles/${role.id}`);
}

export async function addRoundAction(roleId: string, formData: FormData) {
  const user = await requireCoordinatorUser();
  const role = await prisma.jobRole.findUniqueOrThrow({
    where: { id: roleId },
    select: { id: true, coordinatorId: true }
  });

  requireRoleCoordinator(user, role);

  try {
    await assertRoleConfigurationIsUnlocked(role.id);
  } catch (error) {
    redirectWithError(
      `/coordinator/roles/${roleId}`,
      error instanceof Error ? error.message : "Role configuration is locked."
    );
  }

  const parsed = roundSchema.safeParse({
    name: formData.get("name"),
    order: formData.get("order"),
    durationMinutes: formData.get("durationMinutes")
  });

  if (!parsed.success) {
    redirectWithError(
      `/coordinator/roles/${roleId}`,
      parsed.error.issues[0]?.message ?? "Invalid round."
    );
  }

  try {
    await prisma.round.create({
      data: {
        roleId,
        name: parsed.data.name,
        order: parsed.data.order,
        durationMinutes: parsed.data.durationMinutes
      }
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      redirectWithError(
        `/coordinator/roles/${roleId}`,
        "Round order must be unique within this role."
      );
    }

    throw error;
  }

  revalidatePath(`/coordinator/roles/${roleId}`);
}

export async function addEvaluationAreaAction(roleId: string, formData: FormData) {
  const user = await requireCoordinatorUser();
  const role = await prisma.jobRole.findUniqueOrThrow({
    where: { id: roleId },
    select: { id: true, coordinatorId: true }
  });

  requireRoleCoordinator(user, role);

  try {
    await assertRoleConfigurationIsUnlocked(role.id);
  } catch (error) {
    redirectWithError(
      `/coordinator/roles/${roleId}`,
      error instanceof Error ? error.message : "Role configuration is locked."
    );
  }

  const parsed = evaluationAreaSchema.safeParse({
    name: formData.get("name"),
    rubric: formData.get("rubric")
  });

  if (!parsed.success) {
    redirectWithError(
      `/coordinator/roles/${roleId}`,
      parsed.error.issues[0]?.message ?? "Invalid evaluation area."
    );
  }

  await prisma.evaluationArea.create({
    data: {
      roleId,
      name: parsed.data.name,
      rubric: parsed.data.rubric
    }
  });

  revalidatePath(`/coordinator/roles/${roleId}`);
}

export async function updateRoleStatusAction(roleId: string, status: RoleStatus) {
  const user = await requireCoordinatorUser();
  const role = await prisma.jobRole.findUniqueOrThrow({
    where: { id: roleId },
    select: { id: true, coordinatorId: true }
  });

  requireRoleCoordinator(user, role);

  if (status !== RoleStatus.Open && status !== RoleStatus.Closed) {
    redirectWithError(`/coordinator/roles/${roleId}`, "Role status must be Open or Closed.");
  }

  await prisma.jobRole.update({
    where: { id: role.id },
    data: { status }
  });

  revalidatePath(`/coordinator/roles/${roleId}`);
  revalidatePath("/coordinator/roles");
  redirect(`/coordinator/roles/${roleId}?statusUpdated=${status}`);
}
