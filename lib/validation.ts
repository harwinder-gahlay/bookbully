import { z } from "zod";
import { isIsoDate } from "@/lib/calculations/dates";

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max.toLocaleString("en-US")} characters.`);
const isoDate = z.string().refine(isIsoDate, "Choose a date.");
const wholeNumber = (message: string) =>
  z.string().trim().regex(/^\d{1,9}$/, message).transform(Number);

export const emailField = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
export const passwordField = z.string().min(10, "Use at least 10 characters.").max(72, "Use 72 characters or fewer.");
const nameField = text(120).min(1, "Enter your name.");

export const loginSchema = z.object({ email: emailField, password: z.string().min(1, "Enter your password.") });
export const emailSchema = z.object({ email: emailField });
export const registerSchema = z.object({
  full_name: nameField,
  email: emailField,
  password: passwordField,
  agree: z.boolean().refine(Boolean, "Please accept the terms to join."),
});
export const newPasswordSchema = z
  .object({ password: passwordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match." });
export const changePasswordSchema = z
  .object({ current: z.string().min(1, "Enter your current password."), password: passwordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords do not match." });

export const profileSchema = z.object({ full_name: nameField, timezone: z.string().min(1, "Choose a time zone.").max(64) });

export const newsletterSchema = z.object({
  email: emailField,
  consent: z.boolean().refine(Boolean, "Please confirm that you would like our emails."),
  /** Hidden from people. A filled value means a bot. */
  website: z.string().max(200).optional(),
});

export const checkInSchema = z
  .object({
    date: isoDate,
    pages: wholeNumber("Enter a whole number of pages, 0 or more.").refine((n) => n <= 2000, "Enter 2,000 pages or fewer."),
    distracted: z.enum(["yes", "no"]).nullish(),
    book: text(200).optional(),
    reflection: text(4000).optional(),
    word: text(200).optional(),
  })
  .refine((v) => v.pages === 0 || v.distracted, { path: ["distracted"], message: "Choose yes or no." });
export type CheckInInput = z.input<typeof checkInSchema>;

export const goalSchema = z
  .object({
    title: text(120).min(1, "Give the goal a title."),
    description: text(1000),
    target_pages: wholeNumber("Enter a whole number of pages.").refine((n) => n >= 1 && n <= 100_000_000, "Enter between 1 and 100,000,000."),
    start_date: isoDate,
    end_date: isoDate,
    weekly_focus: text(500),
  })
  .refine((v) => v.end_date >= v.start_date, { path: ["end_date"], message: "The end date must be on or after the start date." })
  .refine((v) => Date.parse(v.end_date) - Date.parse(v.start_date) <= 366 * 86_400_000, { path: ["end_date"], message: "Keep a goal to one year or less." });
export type GoalInput = z.input<typeof goalSchema>;

export const challengeSchema = z
  .object({
    title: text(120).min(1, "Give the challenge a title."),
    description: text(2000).min(1, "Describe the challenge."),
    start_date: isoDate,
    end_date: isoDate,
  })
  .refine((v) => v.end_date >= v.start_date, { path: ["end_date"], message: "The end date must be on or after the start date." });
export type ChallengeInput = z.input<typeof challengeSchema>;

export const responseSchema = z.object({ response: text(1500).min(1, "Write a response first.") });

export const bookSchema = z.object({
  title: text(200).min(1, "Enter the book's name."),
  author: text(200),
  status: z.enum(["reading", "completed"]),
});
export type BookInput = z.input<typeof bookSchema>;

export const learningSchema = z.object({
  entry_type: z.enum(["reflection", "vocabulary"]),
  content: text(4000).min(1, "Write something first."),
  entry_date: isoDate,
  related_book_id: z.union([z.uuid(), z.literal("")]),
});
export type LearningInput = z.input<typeof learningSchema>;

export const idSchema = z.uuid();
