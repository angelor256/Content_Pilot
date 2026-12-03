import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.").max(254);
export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.");

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password.").max(72) });
export const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Tell us your name.").max(120),
  email: emailSchema,
  password: passwordSchema,
});
export const workspaceSchema = z.object({
  name: z.string().trim().min(1, "Give your workspace a name.").max(80, "Use at most 80 characters."),
});
export const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Your name can’t be empty.").max(120),
  language: z.enum(["en", "es"]),
});

export type FormState = {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
};

export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Only allow same-site relative redirects (blocks open-redirect via ?next=). */
export function safeNext(value: FormDataEntryValue | string | null | undefined): string {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") && !v.includes("\\") ? v : "/";
}
