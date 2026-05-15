# Data Flow Plan

## 1. Authentication Boundary

1. A user registers with name, email, password, and one or both role flags.
2. The server validates input with Zod, hashes the password with bcrypt, and stores only `passwordHash`.
3. On login, the server verifies the password, creates a persisted `Session`, and stores an opaque session token in an HTTP-only cookie.
4. Protected routes and all mutations resolve the session server-side before touching business data.

## 2. Coordinator Role Setup

1. A coordinator creates a `JobRole`.
2. The coordinator adds ordered `Round` records and role-scoped `EvaluationArea` records.
3. Before edits to rounds or evaluation areas, the server checks whether any feedback exists for candidates under that role.
4. If feedback exists, configuration edits are rejected to preserve historical scoring integrity.

## 3. Candidate Pipeline

1. A coordinator adds a `Candidate` to an open role.
2. The server finds the first round by lowest positive order and sets it as `currentRoundId`.
3. Candidate status starts as `Active`.
4. Advancement checks that the candidate is active and has at least one completed interview with feedback for the current round.
5. Terminal decisions set status to `Hired`, `Rejected`, or `Withdrawn` and prevent future scheduling.

## 4. Interview Scheduling

1. A coordinator schedules an `Interview` for the candidate's current round.
2. The server validates future `scheduledAt`, positive duration, active candidate status, and an interviewer with `isInterviewer = true`.
3. The server checks overlapping assigned interviews for the interviewer and returns a warning to the UI.
4. Overlaps are visible but not blocked unless we choose the optional stricter behavior later.

## 5. Feedback Submission

1. The interviewer dashboard queries only interviews where `interviewerId` matches the current user.
2. After `scheduledAt` has passed, the assigned interviewer can submit feedback.
3. The server validates one rating per role evaluation area, each rating as `1..5` or `Not assessed`.
4. Feedback creation writes one `Feedback` row and one `FeedbackRating` row per evaluation area, then marks the interview `Completed`.
5. Feedback edits are allowed only while the candidate remains active on that same round.

## 6. Coordinator Review

1. The candidate detail page loads the candidate, role, ordered rounds, interviews, feedback, ratings, and interviewer names.
2. The UI groups feedback by round.
3. The current round section highlights completed feedback and pending scheduled interviews.
4. Coordinator actions call server-side workflow functions for advance, hire, reject, and withdraw.

## 7. List Views

1. Dashboards read query params for filters, sort order, and page.
2. Server queries apply filters and sorting before pagination.
3. Default page size is 20.
4. Pagination links preserve the active filters and sort parameters.
