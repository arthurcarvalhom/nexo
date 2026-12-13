import DashboardEditor, {
  type LinkData,
  type ProfileData,
} from "@/components/dashboard-editor";
import {
  addLinkAction,
  deleteLinkAction,
  saveProfileAction,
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

  const [{ data: profile, error: profileError }, { data: links, error: linksError }] =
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
    ]);

  if (profileError || linksError) {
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
      saveProfileAction={saveProfileAction}
      addLinkAction={addLinkAction}
      updateLinkAction={updateLinkAction}
      deleteLinkAction={deleteLinkAction}
      signOutAction={signOutAction}
    />
  );
}
