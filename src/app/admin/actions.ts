"use server";

import type { ActionState } from "@/components/dashboard-editor";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getString, uuidSchema } from "@/lib/validation";
import { revalidatePath } from "next/cache";

const failure = (message: string): ActionState => ({ error: message });
const success = (message: string): ActionState => ({ success: message });

async function getAdminContext() {
  const supabase = await createSupabaseServerClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { supabase, user: null, failure: "unauthenticated" as const };
  }

  const { data: isAdmin, error: roleError } = await supabase.rpc(
    "is_current_user_admin",
  );
  if (roleError) {
    console.error("getAdminContext: role lookup failed", { code: roleError.code });
    return { supabase, user: null, failure: "role_unavailable" as const };
  }
  if (isAdmin !== true) {
    return { supabase, user: null, failure: "forbidden" as const };
  }

  return { supabase, user: authData.user, failure: null };
}

function authFailureMessage(
  reason: Exclude<Awaited<ReturnType<typeof getAdminContext>>["failure"], null>,
): string {
  if (reason === "unauthenticated") return "Entre na sua conta para continuar.";
  if (reason === "role_unavailable") {
    return "Não foi possível verificar as permissões administrativas.";
  }
  return "Você não tem permissão para executar esta ação.";
}

function moderationErrorMessage(code: string | undefined): string {
  if (code === "42501") return "Você não tem permissão para executar esta ação.";
  if (code === "P0002") return "A conta ou o link não foi encontrado.";
  if (code === "22023") {
    return "A ação não foi permitida. Verifique a conta, o link e o motivo informado.";
  }
  return "Não foi possível salvar a moderação. Tente novamente.";
}

export async function setAccountSuspensionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await getAdminContext();
  if (context.failure) return failure(authFailureMessage(context.failure));

  const userIdResult = uuidSchema.safeParse(getString(formData, "user_id"));
  const suspendValue = getString(formData, "suspend");
  if (!userIdResult.success) return failure("Identificador de conta inválido.");
  if (suspendValue !== "true" && suspendValue !== "false") {
    return failure("Ação de moderação inválida.");
  }

  const shouldSuspend = suspendValue === "true";
  const reason = getString(formData, "reason").trim();
  if (shouldSuspend && !reason) return failure("Informe o motivo da suspensão.");
  if (reason.length > 500) return failure("O motivo pode ter no máximo 500 caracteres.");

  const { data: username, error } = await context.supabase.rpc(
    "admin_set_account_suspended",
    {
      p_user_id: userIdResult.data,
      p_suspend: shouldSuspend,
      p_reason: reason || null,
    },
  );
  if (error) {
    console.error("setAccountSuspensionAction: moderation failed", {
      code: error.code,
    });
    return failure(moderationErrorMessage(error.code));
  }
  if (typeof username !== "string" || !username) {
    return failure("A moderação foi processada sem retornar o perfil esperado.");
  }

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  revalidatePath(`/${username}`);
  return success(shouldSuspend ? "Conta suspensa." : "Conta reativada.");
}

export async function setLinkActiveAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const context = await getAdminContext();
  if (context.failure) return failure(authFailureMessage(context.failure));

  const linkIdResult = uuidSchema.safeParse(getString(formData, "link_id"));
  const activeValue = getString(formData, "active");
  if (!linkIdResult.success) return failure("Identificador de link inválido.");
  if (activeValue !== "true" && activeValue !== "false") {
    return failure("Ação de moderação inválida.");
  }

  const shouldBeActive = activeValue === "true";
  const { data: username, error } = await context.supabase.rpc(
    "admin_set_link_active",
    {
      p_link_id: linkIdResult.data,
      p_active: shouldBeActive,
    },
  );
  if (error) {
    console.error("setLinkActiveAction: moderation failed", { code: error.code });
    return failure(moderationErrorMessage(error.code));
  }
  if (typeof username !== "string" || !username) {
    return failure("A moderação foi processada sem retornar o perfil esperado.");
  }

  revalidatePath("/admin");
  revalidatePath(`/${username}`);
  return success(shouldBeActive ? "Link reativado." : "Link ocultado.");
}
