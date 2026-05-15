import { CandidateStatus, InterviewStatus } from "@prisma/client";

export function assertCandidateIsActive(status: CandidateStatus) {
  if (status !== CandidateStatus.Active) {
    throw new Error("This candidate is in a terminal state and cannot be modified.");
  }
}

export function assertInterviewCanReceiveFeedback(scheduledAt: Date, status: InterviewStatus) {
  if (status !== InterviewStatus.Scheduled) {
    throw new Error("Feedback can only be submitted for a scheduled interview.");
  }

  if (scheduledAt.getTime() > Date.now()) {
    throw new Error("Feedback can only be submitted after the scheduled interview time has passed.");
  }
}

export function assertInterviewCanBeCancelled(status: InterviewStatus, hasFeedback: boolean) {
  if (hasFeedback || status === InterviewStatus.Completed) {
    throw new Error("An interview with submitted feedback cannot be cancelled.");
  }

  if (status === InterviewStatus.Cancelled) {
    throw new Error("This interview is already cancelled.");
  }
}

export function assertScheduledAtIsFuture(scheduledAt: Date) {
  if (scheduledAt.getTime() <= Date.now()) {
    throw new Error("Interview date and time must be in the future.");
  }
}
