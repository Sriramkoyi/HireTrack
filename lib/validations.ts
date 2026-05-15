import { z } from "zod";
import { recommendations } from "@/lib/constants";

const requiredText = (field: string) =>
  z.string().trim().min(1, `${field} is required.`);

export const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address.");

export const registerSchema = z
  .object({
    name: requiredText("Name"),
    email: emailSchema,
    password: z.string().min(8, "Password must be at least 8 characters."),
    isCoordinator: z.boolean(),
    isInterviewer: z.boolean()
  })
  .refine((value) => value.isCoordinator || value.isInterviewer, {
    message: "Choose at least one role.",
    path: ["isCoordinator"]
  });

export const roleSchema = z.object({
  title: requiredText("Role title"),
  description: z.string().trim(),
  status: z.enum(["Open", "Closed"])
});

export const roundSchema = z.object({
  name: requiredText("Round name"),
  order: z.coerce.number().int().positive("Round order must be a positive integer."),
  durationMinutes: z.coerce.number().int().positive("Duration must be positive.")
});

export const evaluationAreaSchema = z.object({
  name: requiredText("Evaluation area name"),
  rubric: z.string().trim()
});

export const candidateSchema = z.object({
  name: requiredText("Candidate name"),
  email: z.union([emailSchema, z.literal("")]).optional(),
  notes: z.string().trim().optional()
});

export const scheduleInterviewSchema = z.object({
  scheduledAt: z.coerce.date({
    required_error: "Interview date and time are required.",
    invalid_type_error: "Enter a valid interview date and time."
  }),
  durationMinutes: z.coerce.number().int().positive("Duration must be positive."),
  interviewerId: requiredText("Interviewer")
});

export const feedbackRatingSchema = z.object({
  evaluationAreaId: requiredText("Evaluation area"),
  rating: z.union([
    z.coerce.number().int().min(1).max(5),
    z.literal("Not assessed")
  ])
});

export const feedbackSchema = z.object({
  recommendation: z.enum(recommendations),
  comments: z.string().trim(),
  ratings: z.array(feedbackRatingSchema).min(1, "At least one rating is required.")
});
