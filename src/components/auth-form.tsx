"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { FormAction } from "./dashboard-editor";

interface AuthFormProps {
  mode: "login" | "signup";
  action: FormAction;
}

function SubmitButton({ mode, pending }: { mode: AuthFormProps["mode"]; pending: boolean }) {
  return (
    <button className="button button-dark auth-submit" type="submit" disabled={pending}>
      {pending ? "Aguarde…" : mode === "signup" ? "Criar meu espaço" : "Entrar na minha conta"}
      <span aria-hidden="true">↗</span>
    </button>
  );
}

export default function AuthForm({ mode, action }: AuthFormProps) {
  const [state, formAction, isPending] = useActionState(action, {});
  const isSignup = mode === "signup";

  return (
    <main className="auth-page" aria-labelledby="auth-heading">
      <div className="auth-orbit auth-orbit-one" aria-hidden="true" />
      <div className="auth-orbit auth-orbit-two" aria-hidden="true" />
      <Link className="wordmark auth-brand" href="/" aria-label="Nexo, início">
        <span className="brand-mark">n.</span>
        <span>Nexo</span>
      </Link>

      <section className="auth-card" aria-labelledby="auth-heading">
        <div className="auth-card-kicker"><span aria-hidden="true">✳</span>{isSignup ? "SEU CANTO NA INTERNET" : "BEM-VINDO DE VOLTA"}</div>
        <h1 id="auth-heading">{isSignup ? "Seu espaço começa aqui." : "Que bom ter você de volta."}</h1>
        <p className="auth-intro">{isSignup ? "Um lugar para reunir tudo o que faz você ser você." : "Entre para continuar cuidando do seu espaço."}</p>

        <form className="auth-form" action={formAction}>
          {isSignup && (
            <label className="form-field">
              <span>Seu nome de usuário</span>
              <span className="username-input"><span aria-hidden="true">@</span><input autoComplete="username" aria-describedby="username-hint" name="username" type="text" minLength={3} maxLength={30} pattern="[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?" placeholder="seunome" required /></span>
              <small id="username-hint">Seu username formará o final do seu link público. Use letras, números e hífen; comece e termine com letra ou número.</small>
            </label>
          )}
          <label className="form-field">
            <span>E-mail</span>
            <input autoComplete="email" name="email" type="email" placeholder="voce@email.com" required />
          </label>
          <label className="form-field">
            <span>Senha</span>
            <input autoComplete={isSignup ? "new-password" : "current-password"} name="password" type="password" minLength={isSignup ? 8 : undefined} placeholder={isSignup ? "Pelo menos 8 caracteres" : "Sua senha"} required />
          </label>
          {state.error && <p className="form-feedback form-error" role="alert">{state.error}</p>}
          {state.success && <p className="form-feedback form-success" role="status">{state.success}</p>}
          <SubmitButton mode={mode} pending={isPending} />
          <p className="auth-legal">{isSignup ? "Ao continuar, você concorda com nossos termos de uso e política de privacidade." : "Acesse seu espaço com segurança. Seus links esperam por você."}</p>
        </form>
      </section>

      <p className="auth-switch">
        {isSignup ? "Já tem um espaço?" : "Ainda não tem seu espaço?"}{" "}
        <Link href={isSignup ? "/login" : "/signup"}>{isSignup ? "Entrar na conta" : "Crie sua conta grátis"}</Link>
      </p>
      <Link className="auth-home-link" href="/">← Voltar para o início</Link>
    </main>
  );
}
