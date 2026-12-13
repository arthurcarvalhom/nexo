export type PlanId = "free" | "plus" | "pro" | "business";

export interface PlanConfig {
  id: PlanId;
  name: string;
  priceLabel: string;
  description: string;
  maxLinks: number | null;
  hideBranding: boolean;
  customThemeColors: boolean;
  analytics: boolean;
  featuredLink: boolean;
  features: string[];
}

export const PLANS: Record<PlanId, PlanConfig> = {
  free: {
    id: "free",
    name: "Grátis",
    priceLabel: "R$ 0",
    description: "Para começar sua presença digital.",
    maxLinks: 3,
    hideBranding: false,
    customThemeColors: false,
    analytics: false,
    featuredLink: false,
    features: [
      "Até 3 links no perfil",
      "Foto de perfil e banner (até 3 MB)",
      "Ícones automáticos por plataforma",
    ],
  },
  plus: {
    id: "plus",
    name: "Plus",
    priceLabel: "R$ 9,90/mês",
    description: "Para quem quer mais espaço e identidade própria.",
    maxLinks: 5,
    hideBranding: true,
    customThemeColors: true,
    analytics: false,
    featuredLink: false,
    features: [
      "Até 5 links no perfil",
      "Remove o selo \"feito com Nexo\"",
      "Cores e temas extras no perfil público",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceLabel: "R$ 19,90/mês",
    description: "Para criadores que acompanham resultados.",
    maxLinks: 10,
    hideBranding: true,
    customThemeColors: true,
    analytics: true,
    featuredLink: true,
    features: [
      "Até 10 links no perfil",
      "Tudo do plano Plus",
      "Estatísticas de cliques por link",
      "Destaque no link principal",
    ],
  },
  business: {
    id: "business",
    name: "Business",
    priceLabel: "R$ 39,90/mês",
    description: "Para marcas, equipes e operações sem limites.",
    maxLinks: null,
    hideBranding: true,
    customThemeColors: true,
    analytics: true,
    featuredLink: true,
    features: [
      "Links ilimitados",
      "Tudo do plano Pro",
      "Suporte prioritário",
      "Base pronta para recursos avançados",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "plus", "pro", "business"];

export function getPlanConfig(planId: string | null | undefined): PlanConfig {
  if (planId === "plus" || planId === "pro" || planId === "business") {
    return PLANS[planId];
  }
  return PLANS.free;
}
