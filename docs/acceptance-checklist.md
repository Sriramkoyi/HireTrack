# Acceptance Checklist

Use this checklist for manual review before submission.

- [ ] Register a coordinator user and confirm login works after logout.
- [ ] Register an interviewer user and confirm login works after logout.
- [ ] Inspect storage/code to confirm passwords are hashed with bcrypt.
- [ ] Confirm unauthenticated users are redirected from `/coordinator` and `/interviewer`.
- [ ] As coordinator, create a job role.
- [ ] Add ordered rounds and confirm duplicate round order is rejected.
- [ ] Add evaluation areas and rubric guidance.
- [ ] Add a candidate to an open role and confirm the first round is selected as current stage.
- [ ] Schedule an interview for the candidate's current round.
- [ ] Confirm past scheduled time is rejected.
- [ ] Confirm only users with interviewer permission appear/select successfully.
- [ ] Confirm overlap warning appears when scheduling overlapping interviews for the same interviewer.
- [ ] As interviewer, confirm only assigned interviews are visible.
- [ ] Confirm feedback cannot be submitted before scheduled time.
- [ ] Submit feedback after scheduled time with ratings, recommendation, and comments.
- [ ] Confirm the interview becomes Completed.
- [ ] Confirm coordinator sees feedback and per-area ratings on candidate detail.
- [ ] Confirm a non-assigned interviewer cannot open/submit feedback for that interview.
- [ ] Edit feedback while candidate is still active on that round.
- [ ] Advance candidate only after completed feedback exists.
- [ ] Confirm feedback for the previous round becomes read-only after advancement.
- [ ] Mark candidate Hired, Rejected, or Withdrawn.
- [ ] Confirm terminal candidate cannot receive new scheduled interviews.
- [ ] Confirm scheduled interviews are cancelled after terminal decision.
- [ ] Confirm list filters, sorting, and pagination controls work on role/interviewer lists.
- [ ] Stop and restart the app; confirm data persists.
