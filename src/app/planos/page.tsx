import { Suspense } from "react";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPlanConfig, type PlanId } from "@/lib/plans";
import PlanSelector from "@/components/plan-selector";

async function PlanosHeaderActions() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    return (
      <Link className="button button-dark button-small" href="/dashboard">
        Voltar ao painel
      </Link>
    );
  }

  return (
    <>
      <Link className="login-link" href="/login">Entrar</Link>
      <Link className="button button-dark button-small" href="/signup">Criar meu espaço</Link>
    </>
  );
}

async function PlanosContent() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let currentPlan: PlanId = "free";
  if (user) {
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("plan, status")
      .eq("user_id", user.id)
      .maybeSingle();
    if (sub?.status === "active") {
      currentPlan = getPlanConfig(sub.plan).id;
    }
  }

  return <PlanSelector currentPlan={currentPlan} />;
}

export default function PlanosPage() {
  return (
    <main className="landing">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Nexo, início">
          <span className="brand-mark">n.</span>
          <span>Nexo</span>
        </Link>
        <div className="header-actions">
          <Suspense fallback={<Link className="login-link" href="/login">Entrar</Link>}>
            <PlanosHeaderActions />
          </Suspense>
        </div>
      </header>

      <section className="features-section" style={{ maxWidth: 1040, margin: "0 auto", paddingTop: "3rem", paddingBottom: "4rem" }}>
        <div className="eyebrow">PLANOS E RECURSOS</div>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", marginBottom: "0.75rem" }}>
          Escolha o plano ideal para o seu espaço
        </h1>
        <p style={{ opacity: 0.8, marginBottom: "2.25rem", maxWidth: 620 }}>
          Comece grátis com até 3 links e faça upgrade quando precisar de mais links, estatísticas ou personalização avançada.
        </p>

        <Suspense fallback={<PlanSelector currentPlan="free" />}>
          <PlanosContent />
        </Suspense>
      </section>

      <footer className="site-footer">
        <Link className="wordmark footer-mark" href="/"><span className="brand-mark">n.</span><span>Nexo</span></Link>
        <span>© 2026 Nexo — <Link href="/arthur">Arthur</Link>. Todos os direitos reservados.</span>
        <span style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos de Uso</Link>
          <Link href="/faq">FAQ</Link>
        </span>
      </footer>
    </main>
  );
}
