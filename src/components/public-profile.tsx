import Link from "next/link";
import type { LinkData, ProfileData } from "./dashboard-editor";

function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function LinkPlatformIcon({ url, fallbackIndex }: { url: string; fallbackIndex: string }) {
  const host = getHostname(url);

  if (host === "youtube.com" || host === "youtu.be" || host.endsWith(".youtube.com")) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
      </svg>
    );
  }
  if (host === "github.com" || host.endsWith(".github.com")) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
      </svg>
    );
  }
  if (host === "instagram.com" || host.endsWith(".instagram.com")) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14Zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75ZM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68Zm1.39 9.94v-8.37H5.5v8.37h2.77Z" />
      </svg>
    );
  }
  if (host === "x.com" || host === "twitter.com") {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.65l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.82l4.71 6.23 5.46-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
      </svg>
    );
  }
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    return (
      <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.75a8.18 8.18 0 0 0 4.77 1.52V6.82a4.84 4.84 0 0 1-1-.13Z" />
      </svg>
    );
  }
  if (host === "spotify.com" || host === "open.spotify.com") {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d="M12 1.5A10.5 10.5 0 1 0 22.5 12 10.51 10.51 0 0 0 12 1.5Zm4.82 15.14a.65.65 0 0 1-.9.22c-2.46-1.5-5.56-1.84-9.21-1.01a.66.66 0 0 1-.29-1.28c4-.91 7.42-.52 10.18 1.17a.66.66 0 0 1 .22.9Zm1.28-2.86a.82.82 0 0 1-1.13.27c-2.82-1.73-7.12-2.23-10.45-1.22a.82.82 0 1 1-.48-1.57c3.81-1.16 8.55-.6 11.79 1.39a.82.82 0 0 1 .27 1.13Zm.11-2.98c-3.38-2.01-8.96-2.19-12.19-1.21a.98.98 0 1 1-.57-1.88c3.71-1.13 9.87-.91 13.76 1.4a.98.98 0 0 1-1 1.69Z" />
      </svg>
    );
  }
  if (host === "wa.me" || host === "whatsapp.com" || host === "api.whatsapp.com") {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d="M12.04 2a9.94 9.94 0 0 0-8.48 15.16L2 22l4.98-1.52A9.95 9.95 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.14-.96-.32-1.65-.62-2.9-1.25-4.8-4.18-4.95-4.38-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.78-.36h.56c.18 0 .42-.07.66.5.24.58.83 2.02.9 2.17.07.14.12.31.02.5-.1.2-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.1.98 2.02 1.28 2.31 1.42.29.14.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.66-.14.27.1 1.7.8 1.99.95.29.14.48.22.55.34.07.12.07.7-.17 1.38Z" />
      </svg>
    );
  }
  if (host === "discord.gg" || host === "discord.com") {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d="M20.32 4.37a19.8 19.8 0 0 0-4.93-1.52.07.07 0 0 0-.08.04c-.21.38-.45.87-.62 1.26a18.27 18.27 0 0 0-5.4 0c-.17-.4-.41-.88-.63-1.26a.08.08 0 0 0-.08-.04 19.7 19.7 0 0 0-4.93 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-2a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13c.13-.09.25-.19.37-.29a.08.08 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.07 0a.08.08 0 0 1 .08.01c.12.1.24.2.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.89a.08.08 0 0 0-.04.11c.36.7.78 1.37 1.23 2a.08.08 0 0 0 .08.03 19.83 19.83 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z" />
      </svg>
    );
  }

  return <>{fallbackIndex}</>;
}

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
                <span className="public-link-index">
                  <LinkPlatformIcon url={link.url} fallbackIndex={String(index + 1).padStart(2, "0")} />
                </span>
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
