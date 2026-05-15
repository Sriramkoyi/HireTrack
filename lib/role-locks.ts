import "server-only";

import { prisma } from "@/lib/prisma";

export async function roleHasSubmittedFeedback(roleId: string) {
  const feedbackCount = await prisma.feedback.count({
    where: {
      interview: {
        candidate: {
          roleId
        }
      }
    }
  });

  return feedbackCount > 0;
}

export async function assertRoleConfigurationIsUnlocked(roleId: string) {
  if (await roleHasSubmittedFeedback(roleId)) {
    throw new Error(
      "Rounds and evaluation areas are locked because feedback has already been submitted for this role."
    );
  }
}
