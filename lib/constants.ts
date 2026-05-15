export const candidateStatuses = ["Active", "Hired", "Rejected", "Withdrawn"] as const;
export const interviewStatuses = ["Scheduled", "Completed", "Cancelled"] as const;
export const roleStatuses = ["Open", "Closed"] as const;

export const recommendations = [
  "StrongNo",
  "No",
  "LeanNo",
  "LeanYes",
  "Yes",
  "StrongYes"
] as const;

export const terminalCandidateStatuses = ["Hired", "Rejected", "Withdrawn"] as const;
export const defaultPageSize = 20;
