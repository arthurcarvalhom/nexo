"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import type { ActionState, FormAction } from "@/components/dashboard-editor";
import type { AdminAccount, AdminLink } from "@/lib/validation";

interface AdminPanelProps {
  accounts: AdminAccount[];
  theme: "light" | "dark";
  setAccountSuspensionAction: FormAction;
  setLinkActiveAction: FormAction;
  signOutAction: () => Promise<void>;
}

function Feedback({ state }: { state: ActionState }) {
  if (!state.error && !state.success) return null;
  return (
    <p
      className={`form-feedback ${state.error ? "form-error" : "form-success"}`}
      role={state.error ? "alert" : "status"}
    >
      {state.error ?? state.success}
    </p>
  );
}

function LinkModeration({
  link,
  action,
}: {
  link: AdminLink;
  action: FormAction;
}) {
  const [state, formAction, isPending] = useActionState(action, {});
  const nextActive = !link.is_active;

  return (
    <div className="admin-link-row">
      <div className="admin-link-details">
        <b>{link.title}</b>
        <code>{link.url}</code>
        {link.description && <span>{link.description}</span>}
      </div>
      <form action={formAction} className="admin-link-action">
        <input type="hidden" name="link_id" value={link.id} />
        <input type="hidden" name="active" value={String(nextActive)} />
        <Feedback state={state} />
        <button
          className="button button-outline button-compact"
          type="submit"
          disabled={isPending}
        >
          {isPending ? "Salvando…" : nextActive ? "Reativar link" : "Ocultar link"}
        </button>
      </form>
      <span className={`admin-status ${link.is_active ? "status-active" : "status-suspended"}`}>
        {link.is_active ? "Visível" : "Oculto"}
      </span>
    </div>
  );
}

function AccountCard({
  account,
  suspensionAction,
  linkAction,
}: {
  account: AdminAccount;
  suspensionAction: FormAction;
  linkAction: FormAction;
}) {
  const [state, formAction, isPending] = useActionState(suspensionAction, {});
  const willSuspend = !account.is_suspended;

  return (
    <article className="editor-card admin-account-card">
      <div className="admin-account-header">
        <div className="admin-account-identity">
          <span className="admin-account-username">@{account.username}</span>
          <h2>{account.display_name || account.username}</h2>
          <span className="admin-account-created">
            Conta criada em {new Date(account.created_at).toISOString().slice(0, 10)}
          </span>
        </div>
        <div className="admin-account-badges">
          {account.is_admin && <span className="admin-status status-admin">Administrador</span>}
          <span className={`admin-status ${account.is_suspended ? "status-suspended" : "status-active"}`}>
            {account.is_suspended ? "Suspensa" : "Ativa"}
          </span>
        </div>
      </div>

      {account.is_suspended && account.suspension_reason && (
        <p className="admin-suspension-reason">
          <b>Motivo:</b> {account.suspension_reason}
        </p>
      )}

      <div className="admin-account-actions">
        <form action={formAction} className="admin-suspension-form">
          <input type="hidden" name="user_id" value={account.user_id} />
          <input type="hidden" name="suspend" value={String(willSuspend)} />
          {willSuspend && !account.is_admin && (
            <label className="form-field">
              <span>Motivo da suspensão</span>
              <input
                name="reason"
                type="text"
                maxLength={500}
                required
                placeholder="Explique a regra violada"
              />
            </label>
          )}
          <Feedback state={state} />
          {!account.is_admin && (
            <button
              className={`button button-compact ${willSuspend ? "button-danger" : "button-outline"}`}
              type="submit"
              disabled={isPending}
            >
              {isPending ? "Salvando…" : willSuspend ? "Suspender conta" : "Reativar conta"}
            </button>
          )}
        </form>
        <details className="admin-links-details">
          <summary>
            Links da conta <span>{account.link_count}</span>
          </summary>
          {account.links.length ? (
            <div className="admin-link-list">
              {account.links.map((link) => (
                <LinkModeration key={link.id} link={link} action={linkAction} />
              ))}
            </div>
          ) : (
            <p className="admin-no-links">Esta conta ainda não adicionou links.</p>
          )}
        </details>
      </div>
    </article>
  );
}

export default function AdminPanel({
  accounts,
  theme,
  setAccountSuspensionAction,
  setLinkActiveAction,
  signOutAction,
}: AdminPanelProps) {
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();
  const visibleAccounts = accounts.filter((account) =>
    `${account.username} ${account.display_name ?? ""}`
      .toLowerCase()
      .includes(normalizedSearch),
  );
  const suspendedCount = accounts.filter((account) => account.is_suspended).length;

  return (
    <main className={`dashboard-shell admin-shell dashboard-theme-${theme}`}>
      <aside className="dashboard-sidebar">
        <Link className="wordmark dashboard-brand" href="/" aria-label="Nexo, início">
          <span className="brand-mark">n.</span>
          <span>Nexo</span>
        </Link>
        <div className="sidebar-overline">MODERAÇÃO</div>
        <nav className="dashboard-nav" aria-label="Navegação administrativa">
          <Link className="dashboard-nav-item selected" href="/admin">
            <span aria-hidden="true">⚙</span> Administração
          </Link>
          <Link className="dashboard-nav-item" href="/dashboard">
            <span aria-hidden="true">◫</span> Meu painel
          </Link>
          <Link className="dashboard-nav-item" href="/dashboard#aparencia">
            <span aria-hidden="true">◈</span> Tema do painel
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <form action={signOutAction}>
            <button className="signout-button" type="submit">
              <span aria-hidden="true">↪</span> Sair da conta
            </button>
          </form>
          <div className="sidebar-footnote">Nexo <span>·</span> Seu canto na internet.</div>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="dashboard-breadcrumb">NEXO <span>/</span> ADMINISTRAÇÃO</span>
            <h1>Centro de moderação</h1>
            <p>Revise contas, links e aplique medidas quando necessário.</p>
          </div>
        </header>
        <div className="dashboard-summary admin-summary">
          <span><i className="summary-dot" /> {accounts.length} contas cadastradas</span>
          <span>{suspendedCount} suspensas</span>
        </div>

        <div className="editor-content admin-content">
          <div className="admin-toolbar">
            <div>
              <span className="card-kicker">CONTAS E LINKS</span>
              <h2>Usuários cadastrados</h2>
            </div>
            <label className="admin-search">
              <span>Buscar por nome ou username</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                placeholder="Ex.: arthur"
              />
            </label>
          </div>

          {visibleAccounts.length ? (
            <div className="admin-account-list">
              {visibleAccounts.map((account) => (
                <AccountCard
                  key={account.user_id}
                  account={account}
                  suspensionAction={setAccountSuspensionAction}
                  linkAction={setLinkActiveAction}
                />
              ))}
            </div>
          ) : (
            <div className="editor-card admin-empty-state">
              Nenhuma conta corresponde à busca.
            </div>
          )}
          <p className="admin-footnote">
            Suspender uma conta oculta o perfil e bloqueia alterações. A exclusão permanente não está disponível nesta área.
          </p>
        </div>
      </section>
    </main>
  );
}
