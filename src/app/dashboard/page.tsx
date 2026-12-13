import DashboardEditor, {
  type LinkData,
  type ProfileData,
} from "@/components/dashboard-editor";
import {
  addLinkAction,
  deleteLinkAction,
  saveAvatarAction,
  saveBannerAction,
  saveProfileAction,
  saveThemeAction,
  signOutAction,
  updateLinkAction,
} from "@/app/actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default function DashboardPage() {
  return (
    <Suspense fallback={<main className="dashboard-shell">Carregando seu painel…</main>}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: isSuspended, error: suspensionError } = await supabase.rpc(
    "is_account_suspended",
  );
  if (suspensionError) {
    console.error("DashboardContent: suspension status lookup failed", {
      code: suspensionError.code,
    });
    throw new Error("Não foi possível verificar o status da conta.");
  }
  if (isSuspended) {
    return (
      <main className="dashboard-shell">
        <section className="dashboard-main">
          <div className="editor-content">
            <div className="editor-card suspended-account-notice">
              <span className="card-kicker">ACESSO RESTRITO</span>
              <h1>Esta conta está suspensa</h1>
              <p>Seu perfil e seus links não estão públicos. Entre em contato com o suporte para mais informações.</p>
              <form action={signOutAction}>
                <button className="button button-dark" type="submit">Sair da conta</button>
              </form>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const [
    { data: profile, error: profileError },
    { data: links, error: linksError },
    { data: isAdmin, error: adminError },
  ] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("username, display_name, bio, avatar_url, banner_url, theme")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("links")
        .select("id, title, url, description, is_active, position")
        .eq("user_id", user.id)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase.rpc("is_current_user_admin"),
    ]);

  if (profileError || linksError || adminError) {
    if (adminError) {
      console.error("DashboardContent: admin role lookup failed", {
        code: adminError.code,
      });
    }
    throw new Error("Não foi possível carregar o painel. Tente novamente.");
  }

  const profileData: ProfileData = {
    username: profile?.username ?? "",
    display_name: profile?.display_name ?? "",
    bio: profile?.bio ?? "",
    avatar_url: profile?.avatar_url ?? "",
    banner_url: profile?.banner_url ?? "",
    theme: profile?.theme === "dark" ? "dark" : "light",
  };
  const linkData: LinkData[] = (links ?? []).map((link) => ({
    id: link.id,
    title: link.title,
    url: link.url,
    description: link.description ?? "",
    is_active: link.is_active,
    position: link.position,
  }));

  return (
    <DashboardEditor
      profile={profileData}
      links={linkData}
      isAdmin={isAdmin === true}
      saveProfileAction={saveProfileAction}
      saveAvatarAction={saveAvatarAction}
      saveBannerAction={saveBannerAction}
      saveThemeAction={saveThemeAction}
      addLinkAction={addLinkAction}
      updateLinkAction={updateLinkAction}
      deleteLinkAction={deleteLinkAction}
      signOutAction={signOutAction}
    />
  );
}
