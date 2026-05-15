"use server";

import { CandidateStatus, InterviewStatus, Recommendation } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireInterviewerUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireAssignedInterviewer } from "@/lib/permissions";
import { assertInterviewCanReceiveFeedback } from "@/lib/workflow";
import { feedbackSchema } from "@/lib/validations";

function redirectWithError(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function parseRating(value: string | null) {
  if (!value || value === "Not assessed") {
    return "Not assessed";
  }

  return Number(value);
}

export async function submitFeedbackAction(interviewId: string, formData: FormData) {
  const user = await requireInterviewerUser();
  const detailPath = `/interviewer/interviews/${interviewId}`;

  const interview = await prisma.interview.findUniqueOrThrow({
    where: { id: interviewId },
    include: {
      feedback: true,
      candidate: {
        include: {
          role: {
            include: {
              evaluationAreas: {
                orderBy: { name: "asc" }
              }
            }
          }
        }
      }
    }
  });

  requireAssignedInterviewer(user, interview);

  if (interview.feedback) {
    redirectWithError(detailPath, "Feedback has already been submitted for this interview.");
  }

  try {
    assertInterviewCanReceiveFeedback(interview.scheduledAt, interview.status);
  } catch (error) {
    redirectWithError(
      detailPath,
      error instanceof Error
        ? error.message
        : "Feedback can only be submitted after the scheduled interview time."
    );
  }

  if (interview.candidate.role.evaluationAreas.length === 0) {
    redirectWithError(detailPath, "This role has no evaluation areas to score.");
  }

  const ratings = interview.candidate.role.evaluationAreas.map((area) => ({
    evaluationAreaId: area.id,
    rating: parseRating(String(formData.get(`rating-${area.id}`) ?? ""))
  }));

  const parsed = feedbackSchema.safeParse({
    recommendation: formData.get("recommendation"),
    comments: formData.get("comments") ?? "",
    ratings
  });

  if (!parsed.success) {
    redirectWithError(detailPath, parsed.error.issues[0]?.message ?? "Invalid feedback.");
  }

  if (parsed.data.ratings.length !== interview.candidate.role.evaluationAreas.length) {
    redirectWithError(detailPath, "A rating is required for every evaluation area.");
  }

  await prisma.$transaction(async (tx) => {
    const feedback = await tx.feedback.create({
      data: {
        interviewId: interview.id,
        interviewerId: user.id,
        recommendation: parsed.data.recommendation as Recommendation,
        comments: parsed.data.comments
      }
    });

    await tx.feedbackRating.createMany({
      data: parsed.data.ratings.map((rating) => ({
        feedbackId: feedback.id,
        evaluationAreaId: rating.evaluationAreaId,
        rating: rating.rating === "Not assessed" ? null : rating.rating
      }))
    });

    await tx.interview.update({
      where: { id: interview.id },
      data: { status: InterviewStatus.Completed }
    });
  });

  revalidatePath(detailPath);
  redirect(`${detailPath}?submitted=1`);
}

export async function updateFeedbackAction(interviewId: string, formData: FormData) {
  const user = await requireInterviewerUser();
  const detailPath = `/interviewer/interviews/${interviewId}`;

  const interview = await prisma.interview.findUniqueOrThrow({
    where: { id: interviewId },
    include: {
      feedback: true,
      candidate: {
        include: {
          role: {
            include: {
              evaluationAreas: {
                orderBy: { name: "asc" }
              }
            }
          }
        }
      }
    }
  });

  requireAssignedInterviewer(user, interview);

  if (!interview.feedback) {
    redirectWithError(detailPath, "Feedback has not been submitted yet.");
  }

  if (interview.candidate.status !== CandidateStatus.Active) {
    redirectWithError(
      detailPath,
      "Feedback is read-only because the candidate is no longer active."
    );
  }

  if (interview.candidate.currentRoundId !== interview.roundId) {
    redirectWithError(
      detailPath,
      "Feedback is read-only because the candidate has advanced past this round."
    );
  }

  const ratings = interview.candidate.role.evaluationAreas.map((area) => ({
    evaluationAreaId: area.id,
    rating: parseRating(String(formData.get(`rating-${area.id}`) ?? ""))
  }));

  const parsed = feedbackSchema.safeParse({
    recommendation: formData.get("recommendation"),
    comments: formData.get("comments") ?? "",
    ratings
  });

  if (!parsed.success) {
    redirectWithError(detailPath, parsed.error.issues[0]?.message ?? "Invalid feedback.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.feedback.update({
      where: { id: interview.feedback!.id },
      data: {
        recommendation: parsed.data.recommendation as Recommendation,
        comments: parsed.data.comments
      }
    });

    await tx.feedbackRating.deleteMany({
      where: { feedbackId: interview.feedback!.id }
    });

    await tx.feedbackRating.createMany({
      data: parsed.data.ratings.map((rating) => ({
        feedbackId: interview.feedback!.id,
        evaluationAreaId: rating.evaluationAreaId,
        rating: rating.rating === "Not assessed" ? null : rating.rating
      }))
    });
  });

  revalidatePath(detailPath);
  redirect(`${detailPath}?edited=1`);
}
