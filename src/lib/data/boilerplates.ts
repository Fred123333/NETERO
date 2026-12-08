export interface Boilerplate {
  id: string;
  name: string;
  description: string;
  image: string;
  badge: "FREE" | "PREMIUM";
  rating: number;
  price: string;
  ctaVariant: "primary" | "ghost";
  tags: string[];
}

export const boilerplates: Boilerplate[] = [
  {
    id: "saas-ai-copilot",
    name: "SaaS AI Copilot Starter",
    description:
      "L'ossature idÃ©ale pour lancer un micro-SaaS d'IA gÃ©nÃ©rative : chat avec streaming tokens, upload de PDF vectorisÃ©s et souscription mensuelle Stripe.",
    image: "/images/boilerplate-saas-ai.png",
    badge: "FREE",
    rating: 4.9,
    price: "0 â‚¬",
    ctaVariant: "ghost",
    tags: ["Next.js 15", "OpenAI SDK", "Supabase", "Stripe"],
  },
  {
    id: "multi-tenant-b2b",
    name: "Multi-Tenant B2B Enterprise",
    description:
      "ConÃ§u pour les contrats Ã©levÃ©s : authentification SAML/SSO via WorkOS, audit log complet, espaces de travail sÃ©parÃ©s et emails transactionnels Resend.",
    image: "/images/boilerplate-b2b-enterprise.png",
    badge: "PREMIUM",
    rating: 5.0,
    price: "Inclus Pro",
    ctaVariant: "primary",
    tags: ["WorkOS SSO", "Prisma", "PostgreSQL", "Resend"],
  },
  {
    id: "bookshelf-ebook-store",
    name: "BookShelf â€” BibliothÃ¨que E-books",
    description:
      "Landing page e-commerce pour vendre des e-books : catalogue filtrable par genre, fiches produits, panier et paiement sÃ©curisÃ© Lygos. PrÃªte Ã  personnaliser.",
    image: "/images/catalogue/boilerplate_1.png",
    badge: "FREE",
    rating: 4.9,
    price: "0 â‚¬",
    ctaVariant: "ghost",
    tags: ["Next.js", "Tailwind CSS", "Lygos", "Lucide"],
  },
];
