"use server";

import type { ActionState } from "@/components/dashboard-editor";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  emailSchema,
  firstValidationMessage,
  getCheckbox,
  getString,
  linkSchema,
  linkPositionSchema,
  passwordSchema,
  profileSchema,
  uuidSchema,
  usernameSchema,
} from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const failure = (message: string): ActionState => ({ error: message });
const success = (message: string): ActionState => ({ success: message });

async function getAuthenticatedUser() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return { supabase, user: null };
  }

  return { supabase, user: data.user };
}

export async function signInAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await getAuthenticatedUser();
  const emailResult = emailSchema.safeParse(getString(formData, "email"));
  const passwordResult = passwordSchema.safeParse(getString(formData, "password"));

  if (!emailResult.success) return failure(firstValidationMessage(emailResult.error));
  if (!passwordResult.success) return failure(firstValidationMessage(passwordResult.error));

  const { error } = await supabase.auth.signInWithPassword({
    email: emailResult.data,
    password: passwordResult.data,
  });

  if (error) {
    return failure(
      "Não foi possível entrar. Verifique o e-mail e a senha e tente novamente.",
    );
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signUpAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await getAuthenticatedUser();
  const usernameResult = usernameSchema.safeParse(getString(formData, "username"));
  const emailResult = emailSchema.safeParse(getString(formData, "email"));
  const passwordResult = passwordSchema.safeParse(getString(formData, "password"));

  if (!usernameResult.success)
    return failure(firstValidationMessage(usernameResult.error));
  if (!emailResult.success) return failure(firstValidationMessage(emailResult.error));
  if (!passwordResult.success)
    return failure(firstValidationMessage(passwordResult.error));

  let origin: URL;
  try {
    origin = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
    if (
      !["http:", "https:"].includes(origin.protocol) ||
      origin.username ||
      origin.password
    ) {
      throw new Error("Invalid app origin");
    }
  } catch {
    return failure("A URL pública do app está configurada incorretamente.");
  }
  const callbackUrl = new URL("/auth/callback", origin);

  const { data, error } = await supabase.auth.signUp({
    email: emailResult.data,
    password: passwordResult.data,
    options: {
      data: { username: usernameResult.data },
      emailRedirectTo: callbackUrl.toString(),
    },
  });

  if (error) {
    if (error.code === "23505" || /username/i.test(error.message)) {
      return failure("Esse username já está em uso. Escolha outro.");
    }

    return failure(
      "Não foi possível criar a conta. Confira os dados ou tente novamente mais tarde.",
    );
  }

  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }

  return success(
    "Conta criada. Verifique seu e-mail para confirmar o cadastro e entrar.",
  );
}

export async function saveProfileAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return failure("Sua sessão expirou. Entre novamente.");

  const result = profileSchema.safeParse({
    username: getString(formData, "username"),
    displayName: getString(formData, "display_name"),
    bio: getString(formData, "bio"),
    avatarUrl: getString(formData, "avatar_url"),
  });
  if (!result.success) return failure(firstValidationMessage(result.error));

  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      username: result.data.username,
      display_name: result.data.displayName,
      bio: result.data.bio,
      avatar_url: result.data.avatarUrl,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) {
    if (error.code === "23505") {
      return failure("Esse username já está em uso. Escolha outro.");
    }
    return failure("Não foi possível salvar o perfil. Tente novamente.");
  }

  revalidatePath("/dashboard");
  revalidatePath(`/${result.data.username}`);
  return success("Perfil salvo.");
}

export async function addLinkAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return failure("Sua sessão expirou. Entre novamente.");

  const result = linkSchema.safeParse({
    title: getString(formData, "title"),
    url: getString(formData, "url"),
    description: getString(formData, "description"),
    isActive: formData.has("isActive")
      ? getCheckbox(formData, "isActive")
      : formData.has("is_active")
        ? getCheckbox(formData, "is_active")
        : true,
  });
  if (!result.success) return failure(firstValidationMessage(result.error));

  const { data: lastLink } = await supabase
    .from("links")
    .select("position")
    .eq("user_id", user.id)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const requestedPosition = getString(formData, "position");
  const positionResult = requestedPosition
    ? linkPositionSchema.safeParse(requestedPosition)
    : null;
  if (positionResult && !positionResult.success) {
    return failure(firstValidationMessage(positionResult.error));
  }

  const { error } = await supabase.from("links").insert({
    user_id: user.id,
    title: result.data.title,
    url: result.data.url,
    description: result.data.description,
    is_active: result.data.isActive,
    position: positionResult?.success
      ? positionResult.data
      : (lastLink?.position ?? -1) + 1,
  });

  if (error) return failure("Não foi possível adicionar o link. Tente novamente.");

  revalidatePath("/dashboard");
  return success("Link adicionado.");
}

export async function updateLinkAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return failure("Sua sessão expirou. Entre novamente.");

  const idResult = uuidSchema.safeParse(getString(formData, "id"));
  const result = linkSchema.safeParse({
    title: getString(formData, "title"),
    url: getString(formData, "url"),
    description: getString(formData, "description"),
    isActive: formData.has("isActive")
      ? getCheckbox(formData, "isActive")
      : formData.has("is_active")
        ? getCheckbox(formData, "is_active")
        : true,
  });
  const positionResult = linkPositionSchema.safeParse(
    getString(formData, "position"),
  );

  if (!idResult.success) return failure(firstValidationMessage(idResult.error));
  if (!result.success) return failure(firstValidationMessage(result.error));
  if (!positionResult.success)
    return failure(firstValidationMessage(positionResult.error));

  const { data, error } = await supabase
    .from("links")
    .update({
      title: result.data.title,
      url: result.data.url,
      description: result.data.description,
      is_active: result.data.isActive,
      position: positionResult.data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", idResult.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return failure("Não foi possível atualizar o link. Tente novamente.");
  if (!data) return failure("O link não foi encontrado ou não pertence à sua conta.");

  revalidatePath("/dashboard");
  return success("Link atualizado.");
}

export async function deleteLinkAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) return failure("Sua sessão expirou. Entre novamente.");

  const idResult = uuidSchema.safeParse(getString(formData, "id"));
  if (!idResult.success) return failure(firstValidationMessage(idResult.error));

  const { data, error } = await supabase
    .from("links")
    .delete()
    .eq("id", idResult.data)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) return failure("Não foi possível excluir o link. Tente novamente.");
  if (!data) return failure("O link não foi encontrado ou não pertence à sua conta.");

  revalidatePath("/dashboard");
  return success("Link excluído.");
}

export async function signOutAction(): Promise<void> {
  const { supabase, user } = await getAuthenticatedUser();
  if (user) {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error("Não foi possível encerrar a sessão.");
  }

  revalidatePath("/", "layout");
  redirect("/login");
}
