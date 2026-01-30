import { z } from "zod";

const userRoleSchema = z.enum(["ADMIN", "OPERATOR", "WAREHOUSE", "VIEWER"]);

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email("Email non valida"),
    password: z.string().min(8, "Password almeno 8 caratteri"),
    role: userRoleSchema.optional().default("VIEWER"),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Email non valida"),
    password: z.string().min(1, "Password richiesta"),
  }),
});

/** Registrazione pubblica (solo email + password, ruolo VIEWER) */
export const registerPublicSchema = z.object({
  body: z.object({
    email: z.string().email("Email non valida"),
    password: z.string().min(8, "Password almeno 8 caratteri"),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>["body"];
export type LoginInput = z.infer<typeof loginSchema>["body"];
