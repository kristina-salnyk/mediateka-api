import { truncates } from "bcryptjs";
import { z } from "zod";

const emailSchema = z.email().toLowerCase();

export const registerSchema = z.strictObject({
  email: emailSchema,
  // bcrypt ignores everything after 72 bytes, so a longer password would match
  // any other password with the same first 72 bytes.
  password: z
    .string()
    .min(8)
    .refine((password) => !truncates(password), {
      error: "Too big: expected string to have <=72 bytes in UTF-8",
    }),
});

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
