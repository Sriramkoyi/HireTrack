type UserRoleFlags = {
  id: string;
  isCoordinator: boolean;
  isInterviewer: boolean;
};

type OwnedRole = {
  coordinatorId: string;
};

type AssignedInterview = {
  interviewerId: string;
};

export function requireCoordinator(user: UserRoleFlags) {
  if (!user.isCoordinator) {
    throw new Error("Coordinator permission is required.");
  }
}

export function requireInterviewer(user: UserRoleFlags) {
  if (!user.isInterviewer) {
    throw new Error("Interviewer permission is required.");
  }
}

export function requireRoleCoordinator(user: UserRoleFlags, role: OwnedRole) {
  requireCoordinator(user);

  if (role.coordinatorId !== user.id) {
    throw new Error("Only the coordinator who manages this role can perform this action.");
  }
}

export function requireAssignedInterviewer(user: UserRoleFlags, interview: AssignedInterview) {
  requireInterviewer(user);

  if (interview.interviewerId !== user.id) {
    throw new Error("Only the assigned interviewer can submit or edit this feedback.");
  }
}
