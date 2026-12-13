"use client";

import Link from "next/link";
import { useState } from "react";
import { PLAN_ORDER, PLANS, type PlanId } from "@/lib/plans";

export default function PlanSelector({ currentPlan }: { currentPlan: PlanId }) {
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);

  async function handleUpgrade(planId: PlanId) {
    if (planId === "free" || planId === currentPlan) return;
    setError(null);
    setNeedsAuth(false);
    setLoadingPlan(planId);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setNeedsAuth(true);
        setError("Não autorizado. Faça uma conta primeiro — para assinar um plano é preciso estar logado.");
        return;
      }
      if (!res.ok || !data.url) {
        setError(data.error ?? "Não foi possível iniciar o checkout.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Erro de conexão ao iniciar o checkout.");
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div>
      {error && (
        <div className="form-feedback form-error" role="alert" style={{ marginBottom: "1.5rem" }}>
          <p>{error}</p>
          {needsAuth && (
            <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.75rem", flexWrap: "wrap" }}>
              <Link className="button button-dark button-compact" href="/signup">
                Criar conta
              </Link>
              <Link className="button button-outline button-compact" href="/login?next=/planos">
                Já tenho conta (Entrar)
              </Link>
            </div>
          )}
        </div>
      )}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "1.25rem",
        }}
      >
        {PLAN_ORDER.map((id) => {
          const plan = PLANS[id];
          const isCurrent = id === currentPlan;
          return (
            <article
              key={id}
              className="editor-card"
              style={{
                padding: "1.5rem",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "1rem",
                border: isCurrent ? "2px solid currentColor" : undefined,
              }}
            >
              <div>
                <div className="eyebrow" style={{ marginBottom: "0.4rem" }}>
                  {isCurrent ? "SEU PLANO ATUAL" : plan.name.toUpperCase()}
                </div>
                <h2 style={{ fontSize: "1.35rem", marginBottom: "0.25rem" }}>{plan.name}</h2>
                <p style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>
                  {plan.priceLabel}
                </p>
                <p style={{ opacity: 0.8, fontSize: "0.92rem", marginBottom: "1rem" }}>
                  {plan.description}
                </p>
                <ul style={{ display: "grid", gap: "0.45rem", fontSize: "0.9rem", paddingLeft: "1.1rem" }}>
                  {plan.features.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
              </div>

              {id === "free" ? (
                <button className="button button-outline button-compact" type="button" disabled>
                  {isCurrent ? "Plano atual" : "Plano básico"}
                </button>
              ) : (
                <button
                  className="button button-dark button-compact"
                  type="button"
                  disabled={isCurrent || loadingPlan !== null}
                  onClick={() => handleUpgrade(id)}
                >
                  {isCurrent
                    ? "Plano atual"
                    : loadingPlan === id
                      ? "Redirecionando…"
                      : `Assinar ${plan.name}`}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
