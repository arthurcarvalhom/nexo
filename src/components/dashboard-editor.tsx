"use client";

import { useActionState, useState } from "react";
import Link from "next/link";

export type ActionState = { error?: string; success?: string };
export type ProfileData = {
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
  banner_url: string;
  theme: "light" | "dark";
};
export type LinkData = {
  id: string;
  title: string;
  description: string;
  url: string;
  position: number;
  is_active: boolean;
};
export type FormAction = (previousState: ActionState, formData: FormData) => Promise<ActionState>;

interface DashboardEditorProps {
  profile: ProfileData;
  links: LinkData[];
  isAdmin: boolean;
  saveProfileAction: FormAction;
  saveAvatarAction: FormAction;
  saveBannerAction: FormAction;
  saveThemeAction: FormAction;
  addLinkAction: FormAction;
  updateLinkAction: FormAction;
  deleteLinkAction: FormAction;
  signOutAction: () => Promise<void>;
}

function Feedback({ state }: { state: ActionState }) {
  if (!state.error && !state.success) return null;
  return (
    <p className={`form-feedback ${state.error ? "form-error" : "form-success"}`} role={state.error ? "alert" : "status"}>
      {state.error ?? state.success}
    </p>
  );
}

function AvatarForm({ profile, action }: { profile: ProfileData; action: FormAction }) {
  const [state, formAction, isPending] = useActionState(action, {});
  return (
    <form className="avatar-edit" action={formAction} encType="multipart/form-data">
      {profile.avatar_url ? (
        // User-managed avatar URLs cannot use next/image without host configuration.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profile.avatar_url} alt="" />
      ) : <span aria-hidden="true">{profile.display_name.trim().charAt(0).toUpperCase() || "✳"}</span>}
      <label className="form-field"><span>Arquivo da foto <small>· JPEG, PNG ou WebP, até 3 MB</small></span><input name="avatar_file" type="file" accept="image/jpeg,image/png,image/webp" /></label>
      <label className="form-field"><span>Ou URL da foto</span><input name="avatar_url" type="url" defaultValue={profile.avatar_url} placeholder="https://…" /></label>
      <Feedback state={state} />
      <button className="button button-outline button-compact" type="submit" disabled={isPending}>{isPending ? "Salvando…" : "Salvar foto"}</button>
    </form>
  );
}

function ProfileForm({
  profile,
  action,
  saveAvatarAction,
}: {
  profile: ProfileData;
  action: FormAction;
  saveAvatarAction: FormAction;
}) {
  const [state, formAction, isPending] = useActionState(action, {});
  return (
    <div className="editor-card profile-form">
      <div className="card-heading"><div><span className="card-kicker">SUA IDENTIDADE</span><h2>O seu perfil</h2></div><span className="heading-symbol" aria-hidden="true">✳</span></div>
      <div className="profile-form-grid">
        <AvatarForm profile={profile} action={saveAvatarAction} />
        <form className="profile-fields" action={formAction}>
          <label className="form-field"><span>Nome de exibição</span><input name="display_name" type="text" defaultValue={profile.display_name} maxLength={80} required placeholder="Como as pessoas te conhecem" /></label>
          <label className="form-field"><span>Bio <small> · até 160 caracteres</small></span><textarea name="bio" defaultValue={profile.bio} maxLength={160} rows={3} placeholder="Conte um pouquinho sobre você…" /></label>
          <div className="form-footer"><Feedback state={state} /><button className="button button-dark" type="submit" disabled={isPending}>{isPending ? "Salvando…" : "Salvar perfil"} <span aria-hidden="true">↗</span></button></div>
        </form>
      </div>
    </div>
  );
}

function AppearanceForm({
  profile,
  saveBannerAction,
  saveThemeAction,
}: {
  profile: ProfileData;
  saveBannerAction: FormAction;
  saveThemeAction: FormAction;
}) {
  const [bannerState, bannerFormAction, isBannerPending] = useActionState(saveBannerAction, {});
  const [themeState, themeFormAction, isThemePending] = useActionState(saveThemeAction, {});

  return (
    <div className="editor-card appearance-card">
      <div className="appearance-heading"><div><span className="card-kicker">SEU ESPAÇO</span><h2>Aparência</h2></div><span className="heading-symbol" aria-hidden="true">◈</span></div>
      <div className="appearance-grid">
        <div className="appearance-banner-preview" aria-label="Prévia do banner do perfil">
          {profile.banner_url ? (
            // User-managed banner URLs cannot use next/image without host configuration.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.banner_url} alt="" />
          ) : <span>Seu banner aparecerá aqui</span>}
        </div>
        <div className="appearance-controls">
          <form className="appearance-upload-form" action={bannerFormAction} encType="multipart/form-data">
            <label className="form-field"><span>Banner de fundo <small>· JPEG, PNG ou WebP, até 3 MB</small></span><input name="banner_file" type="file" accept="image/jpeg,image/png,image/webp" /></label>
            {profile.banner_url && <label className="remove-banner-control"><input name="remove_banner" type="checkbox" value="true" /><span>Remover o banner</span></label>}
            <div className="form-footer"><Feedback state={bannerState} /><button className="button button-outline button-compact" type="submit" disabled={isBannerPending}>{isBannerPending ? "Salvando…" : "Salvar banner"}</button></div>
          </form>
          <form className="theme-form" action={themeFormAction}>
            <fieldset className="theme-fieldset">
              <legend className="theme-legend">Tema do seu painel</legend>
              <div className="theme-options">
                <label className="theme-choice"><input type="radio" name="theme" value="light" defaultChecked={profile.theme === "light"} /><span><b>Claro</b><small>Interface clara</small></span></label>
                <label className="theme-choice"><input type="radio" name="theme" value="dark" defaultChecked={profile.theme === "dark"} /><span><b>Escuro</b><small>Interface escura</small></span></label>
              </div>
              <p className="theme-hint">Essa escolha afeta apenas o seu painel, não o perfil público.</p>
            </fieldset>
            <div className="form-footer"><Feedback state={themeState} /><button className="button button-outline button-compact" type="submit" disabled={isThemePending}>{isThemePending ? "Salvando…" : "Salvar tema"}</button></div>
          </form>
        </div>
      </div>
    </div>
  );
}

function LinkRow({ link, action, deleteAction }: { link: LinkData; action: FormAction; deleteAction: FormAction }) {
  const [state, formAction, isPending] = useActionState(action, {});
  const [deleteState, deleteFormAction, isDeleting] = useActionState(deleteAction, {});

  return (
    <article className={`link-editor-card ${!link.is_active ? "link-inactive" : ""}`}>
      <div className="link-card-top">
        <span className="link-drag" aria-hidden="true">⠿</span>
        <div className="link-item-title"><b>{link.title || "Link sem título"}</b><span>{link.url}</span></div>
        <span className={`link-state ${link.is_active ? "is-active" : ""}`}><i />{link.is_active ? "Visível" : "Oculto"}</span>
      </div>
      <form className="link-edit-form" action={formAction}>
        <input type="hidden" name="id" value={link.id} />
        <div className="link-fields">
          <label className="form-field"><span>Título</span><input name="title" type="text" defaultValue={link.title} maxLength={100} required /></label>
          <label className="form-field"><span>Endereço do link</span><input name="url" type="url" defaultValue={link.url} required /></label>
          <label className="form-field"><span>Descrição <small>· opcional</small></span><input name="description" type="text" defaultValue={link.description} maxLength={160} placeholder="Uma frase sobre este link" /></label>
          <label className="form-field position-field"><span>Posição</span><input name="position" type="number" min={0} defaultValue={link.position} /></label>
        </div>
        <div className="link-controls">
          <label className="toggle-control"><input name="is_active" type="checkbox" value="true" defaultChecked={link.is_active} /><span className="toggle-track" aria-hidden="true" /><span>Mostrar no perfil</span></label>
          <div className="link-control-actions">
            <Feedback state={state} />
            <button className="button button-outline button-compact" type="submit" disabled={isPending}>{isPending ? "Salvando…" : "Salvar alterações"}</button>
          </div>
        </div>
      </form>
      <form className="delete-link-form" action={deleteFormAction}>
        <input type="hidden" name="id" value={link.id} />
        <Feedback state={deleteState} />
        <button className="text-button delete-button" type="submit" disabled={isDeleting} aria-label={`Remover link ${link.title}`}>{isDeleting ? "Removendo…" : "Remover link"}</button>
      </form>
    </article>
  );
}

function AddLinkForm({ action, nextPosition }: { action: FormAction; nextPosition: number }) {
  const [state, formAction, isPending] = useActionState(action, {});
  return (
    <form className="editor-card add-link-form" action={formAction}>
      <div className="card-heading"><div><span className="card-kicker">MAIS UM CAMINHO</span><h2>Adicionar link</h2></div><span className="add-symbol" aria-hidden="true">＋</span></div>
      <div className="link-fields">
        <label className="form-field"><span>Título</span><input name="title" type="text" maxLength={100} required placeholder="Ex.: Meu portfólio" /></label>
        <label className="form-field"><span>Endereço do link</span><input name="url" type="url" required placeholder="https://…" /></label>
        <label className="form-field"><span>Descrição <small>· opcional</small></span><input name="description" type="text" maxLength={160} placeholder="O que as pessoas vão encontrar?" /></label>
      </div>
      <input type="hidden" name="position" value={nextPosition} />
      <input type="hidden" name="is_active" value="true" />
      <div className="form-footer"><Feedback state={state} /><button className="button button-dark" type="submit" disabled={isPending}>{isPending ? "Adicionando…" : "Adicionar link"} <span aria-hidden="true">＋</span></button></div>
    </form>
  );
}

export default function DashboardEditor({
  profile,
  links,
  isAdmin,
  saveProfileAction,
  saveAvatarAction,
  saveBannerAction,
  saveThemeAction,
  addLinkAction,
  updateLinkAction,
  deleteLinkAction,
  signOutAction,
}: DashboardEditorProps) {
  const publicUrl = `/${encodeURIComponent(profile.username)}`;
  const activeCount = links.filter((link) => link.is_active).length;
  const [copyFeedback, setCopyFeedback] = useState<ActionState>({});

  async function copyPublicUrl() {
    try {
      const absoluteUrl = new URL(publicUrl, window.location.origin).toString();
      await navigator.clipboard.writeText(absoluteUrl);
      setCopyFeedback({ success: "Link copiado para compartilhar." });
    } catch {
      setCopyFeedback({
        error: "Não foi possível copiar. Abra seu perfil e copie o endereço do navegador.",
      });
    }
  }

  return (
    <main className={`dashboard-shell dashboard-theme-${profile.theme}`}>
      <aside className="dashboard-sidebar">
        <Link className="wordmark dashboard-brand" href="/" aria-label="Nexo, início"><span className="brand-mark">n.</span><span>Nexo</span></Link>
        <div className="sidebar-overline">SEU ESPAÇO</div>
        <nav className="dashboard-nav" aria-label="Navegação do painel">
          <a className="dashboard-nav-item selected" href="#perfil"><span aria-hidden="true">◫</span> Editar perfil</a>
          <a className="dashboard-nav-item" href="#aparencia"><span aria-hidden="true">◈</span> Aparência</a>
          <a className="dashboard-nav-item" href="#links"><span aria-hidden="true">↗</span> Seus links <span className="nav-count">{links.length}</span></a>
          {isAdmin && <Link className="dashboard-nav-item" href="/admin"><span aria-hidden="true">⚙</span> Administração</Link>}
        </nav>
        <div className="sidebar-bottom">
          <a className="sidebar-profile-link" href={publicUrl} target="_blank" rel="noopener noreferrer"><span className="sidebar-link-icon">↗</span><span><small>SUA PÁGINA PÚBLICA</small><b>Ver perfil</b></span><span className="sidebar-arrow">↗</span></a>
          <form action={signOutAction}><button className="signout-button" type="submit"><span aria-hidden="true">↪</span> Sair da conta</button></form>
          <div className="sidebar-footnote">Nexo <span>·</span> Seu canto na internet.</div>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header">
          <div><span className="dashboard-breadcrumb">SEU ESPAÇO <span>/</span> EDITOR</span><h1>Bom te ver, {profile.display_name || profile.username}.</h1><p>Deixe seu espaço com a sua cara.</p></div>
          <div className="dashboard-header-actions">
            <div className="dashboard-header-buttons">
              <Link className="button button-outline button-compact" href="/planos">Planos</Link>
              <button className="button button-preview button-copy" type="button" onClick={copyPublicUrl}>Copiar link</button>
              <a className="button button-preview" href={publicUrl} target="_blank" rel="noopener noreferrer">Abrir meu perfil <span aria-hidden="true">↗</span></a>
            </div>
            {copyFeedback.success && <p className="dashboard-share-feedback" role="status">{copyFeedback.success}</p>}
            {copyFeedback.error && <p className="dashboard-share-feedback form-error" role="alert">{copyFeedback.error}</p>}
          </div>
        </header>
        <div className="dashboard-summary"><span><i className="summary-dot" /> Seu perfil está no ar</span><span>{activeCount} {activeCount === 1 ? "link visível" : "links visíveis"}</span></div>

        <div className="editor-content">
          <section id="perfil" className="editor-section">
            <ProfileForm profile={profile} action={saveProfileAction} saveAvatarAction={saveAvatarAction} />
          </section>
          <section id="aparencia" className="editor-section appearance-section">
            <AppearanceForm profile={profile} saveBannerAction={saveBannerAction} saveThemeAction={saveThemeAction} />
          </section>
          <section id="links" className="editor-section links-section">
            <div className="section-title-row"><div><span className="card-kicker">SEU UNIVERSO, EM UM CLIQUE</span><h2>Seus links <span className="count-bubble">{links.length}</span></h2></div><span className="section-side-note">Organize o que quer<br />compartilhar com o mundo.</span></div>
            {links.length ? (
              <div className="link-list">{links.map((link) => <LinkRow key={link.id} link={link} action={updateLinkAction} deleteAction={deleteLinkAction} />)}</div>
            ) : (
              <div className="empty-links"><span className="empty-illustration" aria-hidden="true">↗</span><div><h3>Seu primeiro link começa aqui.</h3><p>Adicione seu portfólio, rede social ou qualquer lugar que queira compartilhar.</p></div></div>
            )}
            <AddLinkForm action={addLinkAction} nextPosition={links.length ? Math.max(...links.map((link) => link.position)) + 1 : 0} />
          </section>
          <p className="dashboard-endnote">Pequenos ajustes, grandes caminhos. <span aria-hidden="true">✳</span></p>
        </div>
      </section>
    </main>
  );
}
