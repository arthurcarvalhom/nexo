"use server";

import type { ActionState } from "@/components/dashboard-editor";
import { getPlanConfig } from "@/lib/plans";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  emailSchema,
  firstValidationMessage,
  getCheckbox,
  getString,
  avatarUrlSchema,
  linkSchema,
  linkPositionSchema,
  passwordSchema,
  profileSchema,
  themeSchema,
  uuidSchema,
  usernameSchema,
} from "@/lib/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const avatarMaxSize = 3_145_728;
const bannerMaxSize = 3_145_728;
type ImageContentType = "image/jpeg" | "image/png" | "image/webp";
type ImageInspection =
  | { contentType: ImageContentType }
  | { error: "empty" | "size" | "format" };

const failure = (message: string): ActionState => ({ error: message });
const success = (message: string): ActionState => ({ success: message });

async function inspectImageFile(file: File, maxSize: number): Promise<ImageInspection> {
  if (file.size === 0) return { error: "empty" };
  if (file.size > maxSize) return { error: "size" };
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return { contentType: "image/jpeg" };
  }
  if (
      header.length >= 8 &&
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47 &&
      header[4] === 0x0d &&
      header[5] === 0x0a &&
      header[6] === 0x1a &&
      header[7] === 0x0a
  ) {
    return { contentType: "image/png" };
  }
  if (
    header.length >= 12 &&
    String.fromCharCode(...header.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...header.slice(8, 12)) === "WEBP"
  ) {
    return { contentType: "image/webp" };
  }
  return { error: "format" };
}

function imageValidationMessage(
  label: string,
  sizeLimit: string,
  inspection: ImageInspection,
): string {
  if ("contentType" in inspection) return "";
  if (inspection.error === "empty") return `O arquivo de ${label} está vazio.`;
  if (inspection.error === "size") return `${label} deve ter até ${sizeLimit}.`;
  return `O arquivo de ${label} precisa ser uma imagem JPEG, PNG ou WebP válida.`;
}

async function getAuthenticatedUser() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return { supabase, user: null };
  }

  return { supabase, user: data.user };
}

type AuthContext = Awaited<ReturnType<typeof getAuthenticatedUser>>;
type ActiveAuthResult =
  | { supabase: AuthContext["supabase"]; user: NonNullable<AuthContext["user"]>; failure: null }
  | {
      supabase: AuthContext["supabase"];
      user: null;
      failure: "unauthenticated" | "status_unavailable" | "suspended";
    };

async function getActiveAuthenticatedUser(): Promise<ActiveAuthResult> {
  const context = await getAuthenticatedUser();
  if (!context.user) return { ...context, failure: "unauthenticated" };

  const { data: isSuspended, error } = await context.supabase.rpc(
    "is_account_suspended",
  );
  if (error) {
    console.error("getActiveAuthenticatedUser: status lookup failed", {
      code: error.code,
    });
    return { ...context, user: null, failure: "status_unavailable" };
  }
  if (isSuspended) return { ...context, user: null, failure: "suspended" };

  return { ...context, failure: null };
}

function activeAuthFailureMessage(
  reason: Exclude<ActiveAuthResult["failure"], null>,
): string {
  if (reason === "suspended") {
    return "Sua conta está suspensa. Entre em contato com o suporte.";
  }
  if (reason === "status_unavailable") {
    return "Não foi possível verificar o status da conta. Tente novamente.";
  }
  return "Sua sessão expirou. Entre novamente.";
}

export async function signInAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { supabase } = await getAuthenticatedUser();
  const emailResult = emailSchema.safeParse(getString(formData, "email"));
  const rawPassword = formData.get("password");
  const password = typeof rawPassword === "string" ? rawPassword : "";

  if (!emailResult.success) return failure(firstValidationMessage(emailResult.error));
  if (!password || password.length > 72) {
    return failure("Informe uma senha válida.");
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: emailResult.data,
    password,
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
  const auth = await getActiveAuthenticatedUser();
  if (auth.failure) return failure(activeAuthFailureMessage(auth.failure));
  const { supabase, user } = auth;

  const result = profileSchema.safeParse({
    displayName: getString(formData, "display_name"),
    bio: getString(formData, "bio"),
  });
  if (!result.success) return failure(firstValidationMessage(result.error));

  const { data, error } = await supabase
    .from("profiles")
    .update({
      display_name: result.data.displayName,
      bio: result.data.bio,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id)
    .select("username")
    .maybeSingle();

  if (error) {
    console.error("saveProfileAction: profile update failed", {
      code: error.code,
    });
    return failure("Não foi possível salvar o perfil. Tente novamente.");
  }
  if (!data) return failure("Não foi possível encontrar seu perfil. Entre novamente.");

  revalidatePath("/dashboard");
  revalidatePath(`/${data.username}`);
  return success("Perfil salvo.");
}

export async function saveAvatarAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await getActiveAuthenticatedUser();
  if (auth.failure) return failure(activeAuthFailureMessage(auth.failure));
  const { supabase, user } = auth;

  const result = avatarUrlSchema.safeParse({
    avatarUrl: getString(formData, "avatar_url"),
  });
  if (!result.success) return failure(firstValidationMessage(result.error));

  const avatarEntry = formData.get("avatar_file");
  if (avatarEntry !== null && !(avatarEntry instanceof File)) {
    return failure("O arquivo da foto é inválido.");
  }
  const avatarFile =
    avatarEntry instanceof File && avatarEntry.name ? avatarEntry : null;
  let avatarUrl = result.data.avatarUrl;

  if (avatarFile) {
    const inspection = await inspectImageFile(avatarFile, avatarMaxSize);
    if (!("contentType" in inspection)) {
      return failure(imageValidationMessage("foto de perfil", "3 MB", inspection));
    }

    const path = `${user.id}/avatar`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, avatarFile, {
        cacheControl: "0",
        contentType: inspection.contentType,
        upsert: true,
      });

    if (uploadError) {
      console.error("saveAvatarAction: avatar upload failed", {
        code: uploadError.statusCode,
      });
      return failure("Não foi possível enviar a foto. Tente novamente.");
    }

    const { publicUrl } = supabase.storage.from("avatars").getPublicUrl(path).data;
    avatarUrl = `${publicUrl}?v=${Date.now()}`;
  } else {
    await supabase.storage.from("avatars").remove([`${user.id}/avatar`]);
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
    .eq("id", user.id)
    .select("username")
    .maybeSingle();
  if (error) {
    console.error("saveAvatarAction: profile update failed", { code: error.code });
    return failure("Não foi possível salvar a foto. Tente novamente.");
  }
  if (!data) return failure("Não foi possível encontrar seu perfil. Entre novamente.");

  revalidatePath("/dashboard");
  revalidatePath(`/${data.username}`);
  return success("Foto de perfil salva.");
}

export async function saveBannerAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await getActiveAuthenticatedUser();
  if (auth.failure) return failure(activeAuthFailureMessage(auth.failure));
  const { supabase, user } = auth;

  const bannerEntry = formData.get("banner_file");
  if (bannerEntry !== null && !(bannerEntry instanceof File)) {
    return failure("O arquivo do banner é inválido.");
  }
  const bannerFile =
    bannerEntry instanceof File && bannerEntry.name ? bannerEntry : null;
  const removeBanner = getCheckbox(formData, "remove_banner");
  if (bannerFile && removeBanner) {
    return failure("Escolha entre enviar um banner ou removê-lo.");
  }
  if (!bannerFile && !removeBanner) {
    return failure("Selecione um banner ou escolha removê-lo.");
  }

  let bannerUrl: string | null = null;
  if (bannerFile) {
    const inspection = await inspectImageFile(bannerFile, bannerMaxSize);
    if (!("contentType" in inspection)) {
      return failure(imageValidationMessage("banner", "3 MB", inspection));
    }

    const path = `${user.id}/banner`;
    const { error: uploadError } = await supabase.storage
      .from("profile-banners")
      .upload(path, bannerFile, {
        cacheControl: "0",
        contentType: inspection.contentType,
        upsert: true,
      });

    if (uploadError) {
      console.error("saveBannerAction: banner upload failed", {
        code: uploadError.statusCode,
      });
      return failure("Não foi possível enviar o banner. Tente novamente.");
    }

    const { publicUrl } = supabase.storage.from("profile-banners").getPublicUrl(path).data;
    bannerUrl = `${publicUrl}?v=${Date.now()}`;
  } else if (removeBanner) {
    await supabase.storage.from("profile-banners").remove([`${user.id}/banner`]);
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ banner_url: bannerUrl, updated_at: new Date().toISOString() })
    .eq("id", user.id)
    .select("username")
    .maybeSingle();
  if (error) {
    console.error("saveBannerAction: profile update failed", { code: error.code });
    return failure("Não foi possível salvar o banner. Tente novamente.");
  }
  if (!data) return failure("Não foi possível encontrar seu perfil. Entre novamente.");

  revalidatePath("/dashboard");
  revalidatePath(`/${data.username}`);
  return success(bannerFile ? "Banner salvo." : "Banner removido.");
}

export async function saveThemeAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await getActiveAuthenticatedUser();
  if (auth.failure) return failure(activeAuthFailureMessage(auth.failure));
  const { supabase, user } = auth;

  const result = themeSchema.safeParse(getString(formData, "theme"));
  if (!result.success) return failure(firstValidationMessage(result.error));

  const { data, error } = await supabase
    .from("profiles")
    .update({ theme: result.data, updated_at: new Date().toISOString() })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("saveThemeAction: theme update failed", { code: error.code });
    return failure("Não foi possível salvar o tema. Tente novamente.");
  }
  if (!data) return failure("Não foi possível encontrar seu perfil. Entre novamente.");

  revalidatePath("/dashboard");
  return success("Tema do painel salvo.");
}

export async function addLinkAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await getActiveAuthenticatedUser();
  if (auth.failure) return failure(activeAuthFailureMessage(auth.failure));
  const { supabase, user } = auth;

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

  const [{ data: subscription }, { count: linkCount }] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("plan, status")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("links")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  const activePlan =
    subscription?.status === "active" ? getPlanConfig(subscription.plan) : getPlanConfig("free");
  if (activePlan.maxLinks !== null && (linkCount ?? 0) >= activePlan.maxLinks) {
    return failure(
      `Você atingiu o limite de ${activePlan.maxLinks} links do plano ${activePlan.name}. Faça upgrade em /planos para adicionar mais.`,
    );
  }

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
  const auth = await getActiveAuthenticatedUser();
  if (auth.failure) return failure(activeAuthFailureMessage(auth.failure));
  const { supabase, user } = auth;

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
  const auth = await getActiveAuthenticatedUser();
  if (auth.failure) return failure(activeAuthFailureMessage(auth.failure));
  const { supabase, user } = auth;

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
  const { supabase } = await getAuthenticatedUser();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error("Não foi possível encerrar a sessão.");

  revalidatePath("/", "layout");
  redirect("/login");
}
