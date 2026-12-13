import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PlanId } from "@/lib/plans";

const PRICE_ENV_BY_PLAN: Record<Exclude<PlanId, "free">, string | undefined> = {
  plus: process.env.STRIPE_PRICE_PLUS,
  pro: process.env.STRIPE_PRICE_PRO,
  business: process.env.STRIPE_PRICE_BUSINESS,
};

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Não autorizado. Faça uma conta primeiro para assinar um plano." },
      { status: 401 },
    );
  }

  let body: { plan?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  const plan = body.plan;
  if (plan !== "plus" && plan !== "pro" && plan !== "business") {
    return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  const priceId = PRICE_ENV_BY_PLAN[plan];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  if (!stripeSecret || !priceId) {
    return NextResponse.json(
      {
        error:
          "Checkout ainda não configurado. Defina STRIPE_SECRET_KEY e STRIPE_PRICE_PLUS / PRO / BUSINESS no .env.local.",
      },
      { status: 503 },
    );
  }

  const params = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    success_url: `${siteUrl}/dashboard?checkout=success`,
    cancel_url: `${siteUrl}/planos?checkout=canceled`,
    client_reference_id: user.id,
    "metadata[user_id]": user.id,
    "metadata[plan]": plan,
  });
  if (user.email) {
    params.set("customer_email", user.email);
  }

  const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeSecret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  const session = await stripeRes.json();
  if (!stripeRes.ok || !session.url) {
    return NextResponse.json(
      { error: session?.error?.message ?? "Erro ao criar sessão de pagamento." },
      { status: 502 },
    );
  }

  return NextResponse.json({ url: session.url });
}
