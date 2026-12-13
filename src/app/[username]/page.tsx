import PublicProfile from "@/components/public-profile";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RESERVED_USERNAMES, usernameSchema } from "@/lib/validation";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type PublicPageProps = {
  params: Promise<{ username: string }>;
};

export default function PublicPage({ params }: PublicPageProps) {
  return (
    <Suspense fallback={<main className="profile-shell">Carregando perfil…</main>}>
      <PublicProfilePage params={params} />
    </Suspense>
  );
}

async function PublicProfilePage({ params }: PublicPageProps) {
  const { username: rawUsername } = await params;
  const result = usernameSchema.safeParse(rawUsername);

  if (!result.success || RESERVED_USERNAMES.has(result.data)) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, username, display_name, bio, avatar_url, banner_url")
    .eq("username", result.data)
    .maybeSingle();

  if (profileError) throw new Error("Não foi possível carregar este perfil.");
  if (!profile) notFound();

  const { data: links, error: linksError } = await supabase
    .from("links")
    .select("id, title, url, description, position")
    .eq("user_id", profile.id)
    .eq("is_active", true)
    .order("position", { ascending: true });

  if (linksError) throw new Error("Não foi possível carregar os links deste perfil.");

  return (
    <PublicProfile
      profile={{
        username: profile.username,
        display_name: profile.display_name ?? "",
        bio: profile.bio ?? "",
        avatar_url: profile.avatar_url ?? "",
        banner_url: profile.banner_url ?? "",
      }}
      links={(links ?? []).map((link) => ({
        id: link.id,
        title: link.title,
        url: link.url,
        description: link.description ?? "",
        is_active: true,
        position: link.position,
      }))}
    />
  );
}
