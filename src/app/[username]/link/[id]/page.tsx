import { RESERVED_USERNAMES, usernameSchema, uuidSchema } from "@/lib/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type LinkDestinationPageProps = {
  params: Promise<{ username: string; id: string }>;
};

export default function LinkDestinationPage({ params }: LinkDestinationPageProps) {
  return (
    <Suspense fallback={<main className="destination-page">Carregando destino…</main>}>
      <LinkDestinationConfirmation params={params} />
    </Suspense>
  );
}

async function LinkDestinationConfirmation({ params }: LinkDestinationPageProps) {
  const { username: rawUsername, id: rawId } = await params;
  const usernameResult = usernameSchema.safeParse(rawUsername);
  const idResult = uuidSchema.safeParse(rawId);

  if (
    !usernameResult.success ||
    RESERVED_USERNAMES.has(usernameResult.data) ||
    !idResult.success
  ) {
    notFound();
  }

  const supabase = await createSupabaseServerClient();
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("username", usernameResult.data)
    .maybeSingle();

  if (profileError) throw new Error("Não foi possível carregar o perfil.");
  if (!profile) notFound();

  const { data: link, error: linkError } = await supabase
    .from("links")
    .select("title, url")
    .eq("id", idResult.data)
    .eq("user_id", profile.id)
    .eq("is_active", true)
    .maybeSingle();

  if (linkError) throw new Error("Não foi possível carregar o destino do link.");
  if (!link) notFound();

  let destination: URL;
  try {
    destination = new URL(link.url);
  } catch {
    notFound();
  }

  if (
    !["http:", "https:"].includes(destination.protocol) ||
    destination.username ||
    destination.password
  ) {
    notFound();
  }

  return (
    <main className="destination-page">
      <article className="destination-card">
        <Link className="destination-brand" href="/" aria-label="Nexo, início">n.</Link>
        <span className="destination-kicker">ANTES DE CONTINUAR</span>
        <h1>Você está saindo do Nexo</h1>
        <p className="destination-intro">Confira o domínio antes de abrir o link.</p>
        <div className="destination-preview">
          <span className="destination-label">LINK</span>
          <strong className="destination-title">{link.title}</strong>
          <span className="destination-label">DOMÍNIO DE DESTINO</span>
          <code className="destination-host">{destination.host}</code>
          {destination.pathname !== "/" && (
            <code className="destination-path">{destination.pathname}</code>
          )}
          {destination.protocol === "http:" && (
            <p className="destination-warning">Este endereço não usa uma conexão HTTPS.</p>
          )}
        </div>
        <p className="destination-disclaimer">
          O Nexo mostra o endereço, mas não analisa o conteúdo do site externo.
          Só continue se você reconhecer o domínio.
        </p>
        <div className="destination-actions">
          <a
            className="button button-dark"
            href={destination.href}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            Continuar para o site <span aria-hidden="true">↗</span>
          </a>
          <Link className="destination-back" href={`/${encodeURIComponent(profile.username)}`}>
            Voltar ao perfil
          </Link>
        </div>
        <footer className="destination-footer">feito com espaço para ser <Link href="/">Nexo</Link></footer>
      </article>
    </main>
  );
}
