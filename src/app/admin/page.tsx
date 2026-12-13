import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import AdminPanel from "@/components/admin-panel";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { adminAccountsSchema } from "@/lib/validation";
import { setAccountSuspensionAction, setLinkActiveAction } from "./actions";
import { signOutAction } from "@/app/actions";

export default function AdminPage() {
  return (
    <Suspense fallback={<main className="dashboard-shell">Carregando área administrativa…</main>}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: isAdmin, error: roleError } = await supabase.rpc(
    "is_current_user_admin",
  );
  if (roleError) {
    console.error("AdminPage: role lookup failed", { code: roleError.code });
    throw new Error("Não foi possível verificar o acesso administrativo.");
  }
  if (isAdmin !== true) notFound();

  const [
    { data: accountRows, error: accountsError },
    { data: profile, error: profileError },
  ] = await Promise.all([
    supabase.rpc("admin_list_accounts"),
    supabase.from("profiles").select("theme").eq("id", user.id).maybeSingle(),
  ]);

  if (accountsError || profileError) {
    console.error("AdminPage: admin data lookup failed", {
      accountsCode: accountsError?.code,
      profileCode: profileError?.code,
    });
    throw new Error("Não foi possível carregar a área administrativa.");
  }
  if (!profile) throw new Error("O perfil administrativo não foi encontrado.");

  const parsedAccounts = adminAccountsSchema.safeParse(accountRows);
  if (!parsedAccounts.success) {
    console.error("AdminPage: admin account data has an invalid shape");
    throw new Error("Os dados administrativos recebidos são inválidos.");
  }

  return (
    <AdminPanel
      accounts={parsedAccounts.data}
      theme={profile.theme === "dark" ? "dark" : "light"}
      setAccountSuspensionAction={setAccountSuspensionAction}
      setLinkActiveAction={setLinkActiveAction}
      signOutAction={signOutAction}
    />
  );
}
