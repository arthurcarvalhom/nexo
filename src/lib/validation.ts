import { z } from "zod";

export const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "auth",
  "dashboard",
  "favicon.ico",
  "help",
  "login",
  "logout",
  "pricing",
  "privacy",
  "signup",
  "terms",
  "settings",
  "support",
  "www",
]);

export const usernameSchema = z
  .string()
  .trim()
  .transform((value) => value.toLowerCase())
  .pipe(
    z
      .string()
      .min(3, "O username precisa ter pelo menos 3 caracteres.")
      .max(30, "O username pode ter no máximo 30 caracteres.")
      .regex(
        /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/,
        "Use apenas letras, números e hífens; não comece ou termine com hífen.",
      )
      .refine(
        (value) => !RESERVED_USERNAMES.has(value),
        "Esse username é reservado.",
      ),
  );

export const emailSchema = z
  .string()
  .trim()
  .email("Informe um e-mail válido.")
  .max(254, "O e-mail é muito longo.");

export const passwordSchema = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.");

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null);

export const profileSchema = z.object({
  displayName: optionalText(80, "O nome pode ter no máximo 80 caracteres."),
  bio: optionalText(160, "A descrição pode ter no máximo 160 caracteres."),
});

export const avatarUrlSchema = z.object({
  avatarUrl: z
    .union([z.literal(""), z.string().trim().max(2048)])
    .transform((value) => value || null)
    .pipe(
      z
        .string()
        .url("Informe uma URL válida para a imagem.")
        .refine((value) => /^https:\/\//i.test(value), "Use uma URL HTTPS.")
        .refine((value) => {
          try {
            const parsed = new URL(value);
            return !parsed.username && !parsed.password;
          } catch {
            return false;
          }
        }, "A URL da imagem não pode conter credenciais.")
        .nullable(),
    ),
});

export const themeSchema = z.enum(["light", "dark"], {
  error: "Escolha um tema válido.",
});

export const adminAccountsSchema = z.array(
  z.object({
    user_id: z.string().uuid(),
    username: z.string().min(1),
    display_name: z.string().nullable(),
    created_at: z.string(),
    is_admin: z.boolean(),
    is_suspended: z.boolean(),
    suspension_reason: z.string().nullable(),
    link_count: z.coerce.number().int().nonnegative(),
    links: z.array(
      z.object({
        id: z.string().uuid(),
        title: z.string(),
        url: z.string().url(),
        description: z.string().nullable(),
        is_active: z.boolean(),
        position: z.number().int(),
      }),
    ),
  }),
);
export type AdminAccount = z.infer<typeof adminAccountsSchema>[number];
export type AdminLink = AdminAccount["links"][number];

export const linkSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Informe um título.")
    .max(100, "O título pode ter no máximo 100 caracteres."),
  url: z
    .string()
    .trim()
    .max(2048, "A URL pode ter no máximo 2048 caracteres.")
    .url("Informe uma URL válida.")
    .refine((value) => /^https?:\/\//i.test(value), "Use uma URL HTTP ou HTTPS.")
    .refine((value) => {
      try {
        const url = new URL(value);
        return !url.username && !url.password;
      } catch {
        return false;
      }
    }, "Remova usuário e senha do endereço do link."),
  description: optionalText(
    160,
    "A descrição do link pode ter no máximo 160 caracteres.",
  ),
  isActive: z.boolean().default(true),
});

export const linkPositionSchema = z.coerce
  .number()
  .int("A posição deve ser um número inteiro.")
  .min(0, "A posição não pode ser negativa.")
  .max(10000, "A posição máxima é 10000.");

export const uuidSchema = z.string().uuid("Identificador de link inválido.");

export function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function getCheckbox(formData: FormData, key: string): boolean {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

export function firstValidationMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Confira os dados informados.";
}
