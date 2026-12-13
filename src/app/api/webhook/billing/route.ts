import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { PlanId } from "@/lib/plans";

function verifyStripeSignature(payload: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((item) => {
      const [k, v] = item.split("=");
      return [k, v];
    }),
  );
  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const actualBuf = Buffer.from(signature, "hex");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!webhookSecret || !supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: "Webhook não configurado." }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!verifyStripeSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 400 });
  }

  const event = JSON.parse(rawBody);
  const adminSupabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (event.type === "checkout.session.completed") {
    const session = event.data?.object;
    const userId = session?.metadata?.user_id ?? session?.client_reference_id;
    const plan = session?.metadata?.plan as PlanId | undefined;

    if (userId && (plan === "plus" || plan === "pro" || plan === "business")) {
      await adminSupabase.from("subscriptions").upsert(
        {
          user_id: userId,
          plan,
          status: "active",
          provider: "stripe",
          provider_customer_id: session.customer ?? null,
          provider_subscription_id: session.subscription ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    }
  } else if (event.type === "customer.subscription.deleted") {
    const subscription = event.data?.object;
    if (subscription?.id) {
      await adminSupabase
        .from("subscriptions")
        .update({ plan: "free", status: "canceled", updated_at: new Date().toISOString() })
        .eq("provider_subscription_id", subscription.id);
    }
  }

  return NextResponse.json({ received: true });
}
