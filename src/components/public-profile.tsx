import Link from "next/link";
import type { LinkData, ProfileData } from "./dashboard-editor";

interface PublicProfileProps {
  profile: Omit<ProfileData, "theme">;
  links: LinkData[];
}

export default function PublicProfile({ profile, links }: PublicProfileProps) {
  const visibleLinks = [...links]
    .filter((link) => link.is_active)
    .sort((a, b) => a.position - b.position);

  return (
    <main className="public-profile-page">
      <div className="public-profile-decor public-decor-one" aria-hidden="true">✳</div>
      <div className="public-profile-decor public-decor-two" aria-hidden="true">↗</div>
      <article className="public-profile-card">
        <div className="public-profile-topline"><Link className="public-brand" href="/" aria-label="Nexo">n.</Link><span>UM LUGAR SÓ SEU</span><span className="public-topline-dot" aria-hidden="true">✳</span></div>
        <div className="public-profile-cover" aria-hidden="true">
          {profile.banner_url && (
            // User-managed banner URLs cannot use next/image without host configuration.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.banner_url} alt="" />
          )}
        </div>
        <header className="public-profile-header">
          {profile.avatar_url ? (
            // User-managed avatar URLs cannot use next/image without host configuration.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="public-avatar" src={profile.avatar_url} alt={`Foto de ${profile.display_name}`} />
          ) : (
            <div className="public-avatar avatar-placeholder" aria-hidden="true">{profile.display_name.trim().charAt(0).toUpperCase() || "✳"}</div>
          )}
          <div className="public-name-kicker"><span /> PRAZER, EU SOU</div>
          <h1>{profile.display_name || profile.username}</h1>
          <p className="public-bio">{profile.bio || "Um pouco do que eu faço e gosto, reunido em um só lugar."}</p>
        </header>
        <nav className="public-link-list" aria-label={`Links de ${profile.display_name || profile.username}`}>
          {visibleLinks.map((link, index) => {
            return (
              <Link className="public-link-card" key={link.id} href={`/${encodeURIComponent(profile.username)}/link/${encodeURIComponent(link.id)}`}>
                <span className="public-link-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="public-link-copy"><strong>{link.title}</strong>{link.description && <small>{link.description}</small>}</span>
                <span className="public-link-arrow" aria-hidden="true">↗</span>
              </Link>
            );
          })}
        </nav>
        {visibleLinks.length === 0 && <p className="public-empty">Novidades chegando por aqui. Volte em breve.</p>}
        <footer className="public-profile-footer"><span>feito com espaço para ser</span><Link href="/">Nexo <span aria-hidden="true">✳</span></Link></footer>
      </article>
    </main>
  );
}
