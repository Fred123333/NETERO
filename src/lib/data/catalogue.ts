export type CatalogueTagIcon =
  | "code"
  | "briefcase"
  | "database"
  | "card"
  | "cloud"
  | "grid"
  | "cart"
  | "wind"
  | "shield"
  | "network"
  | "zap"
  | "boxes"
  | "file"
  | "search"
  | "layers";

export interface CatalogueTag {
  label: string;
  icon: CatalogueTagIcon;
}

export type CatalogueCategory =
  | "SaaS B2B"
  | "IA & Copilotes"
  | "E-commerce"
  | "Mobile-first"
  | "Micro-services";

export type CatalogueTemplateType =
  | "Landing page"
  | "SaaS"
  | "Admin"
  | "Portfolio"
  | "Documentation";

export type CatalogueAccess = "Gratuit" | "Premium" | "Bundle";

export interface CatalogueBoilerplate {
  id: string;
  name: string;
  description: string;
  image: string;
  tags: CatalogueTag[];
  rating: number;
  reviews: number;
  price: string;
  priceLabel: string;
  category: CatalogueCategory;
  templateType: CatalogueTemplateType;
  access: CatalogueAccess;
  stacks: string[];
  popularity: number;
}

export const catalogueCategories: Array<"Tous" | CatalogueCategory> = [
  "Tous",
  "SaaS B2B",
  "IA & Copilotes",
  "E-commerce",
  "Mobile-first",
  "Micro-services",
];

export const catalogueTemplateTypes: Array<"Tous" | CatalogueTemplateType> = [
  "Tous",
  "Landing page",
  "SaaS",
  "Admin",
  "Portfolio",
  "Documentation",
];

export const catalogueAccess: Array<"Tous" | CatalogueAccess | "Bundles"> = [
  "Tous",
  "Gratuit",
  "Premium",
  "Bundles",
];

export const catalogueStacks = [
  "Next.js 15",
  "Supabase",
  "Prisma",
  "Tailwind CSS",
  "Stripe",
  "Lygos",
  "LangChain",
  "PostgreSQL",
];

export const catalogueBoilerplates: CatalogueBoilerplate[] = [
  {
    id: "saas-ai-matrix-starter",
    name: "SaaS AI Matrix Starter",
    description:
      "Template de rÃ©fÃ©rence pour micro-SaaS d'intelligence artificielle : streaming LLM tokens, mÃ©moire sÃ©mantique et facturation Ã  l'usage.",
    image: "/images/catalogue/saas-ai-matrix.png",
    tags: [
      { label: "Next.js 15", icon: "code" },
      { label: "OpenAI API", icon: "briefcase" },
      { label: "Supabase", icon: "database" },
      { label: "Stripe", icon: "card" },
    ],
    rating: 4.9,
    reviews: 248,
    price: "0â‚¬",
    priceLabel: "Free",
    category: "IA & Copilotes",
    templateType: "SaaS",
    access: "Gratuit",
    stacks: ["Next.js 15", "Supabase", "Stripe"],
    popularity: 98,
  },
  {
    id: "b2b-enterprise-multi-tenant",
    name: "B2B Enterprise Multi-Tenant",
    description:
      "Architecture multitenant prÃªte pour les PME et grands comptes : sous-domaines automatisÃ©s, RBAC granulaire et facturation par siÃ¨ge.",
    image: "/images/catalogue/b2b-enterprise.png",
    tags: [
      { label: "Next.js 15", icon: "code" },
      { label: "Prisma", icon: "database" },
      { label: "PostgreSQL", icon: "database" },
      { label: "Auth.js", icon: "shield" },
    ],
    rating: 4.95,
    reviews: 94,
    price: "149â‚¬",
    priceLabel: "Licence",
    category: "SaaS B2B",
    templateType: "Admin",
    access: "Premium",
    stacks: ["Next.js 15", "Prisma", "PostgreSQL"],
    popularity: 95,
  },
  {
    id: "bookshelf-ebook-store",
    name: "BookShelf â€” BibliothÃ¨que E-books",
    description:
      "Landing page e-commerce complÃ¨te pour vendre des e-books : catalogue filtrable par genre, fiches produits, panier et paiement sÃ©curisÃ© Lygos, prÃªte Ã  personnaliser.",
    image: "/images/catalogue/boilerplate_1.png",
    tags: [
      { label: "Next.js", icon: "code" },
      { label: "Tailwind CSS", icon: "wind" },
      { label: "Lygos", icon: "card" },
      { label: "Lucide", icon: "grid" },
    ],
    rating: 4.9,
    reviews: 64,
    price: "0â‚¬",
    priceLabel: "Free",
    category: "E-commerce",
    templateType: "Landing page",
    access: "Gratuit",
    stacks: ["Next.js 15", "Tailwind CSS", "Lygos"],
    popularity: 99,
  },
  {
    id: "micro-saas-quickstart-solo",
    name: "Micro-SaaS Quickstart Solo",
    description:
      "ConÃ§u pour les indie hackers dÃ©sirant expÃ©dier un MVP en un week-end : base SQLite distribuÃ©e, intÃ©gration paiements et dÃ©ploiement en un clic.",
    image: "/images/catalogue/micro-saas.png",
    tags: [
      { label: "Next.js 15", icon: "code" },
      { label: "SQLite / Turso", icon: "database" },
      { label: "Lemonsqueezy", icon: "cart" },
      { label: "Tailwind", icon: "wind" },
    ],
    rating: 4.7,
    reviews: 319,
    price: "0â‚¬",
    priceLabel: "Free",
    category: "SaaS B2B",
    templateType: "SaaS",
    access: "Gratuit",
    stacks: ["Next.js 15", "Tailwind CSS"],
    popularity: 90,
  },
  {
    id: "autonomous-agent-platform",
    name: "Autonomous Agent Platform",
    description:
      "Orchestration complÃ¨te d'agents autonomes avec pont Python FastAPI asynchrone, indexation vectorielle Pinecone et supervision des graphes.",
    image: "/images/catalogue/autonomous-agent.png",
    tags: [
      { label: "Next.js 15", icon: "code" },
      { label: "LangGraph", icon: "network" },
      { label: "FastAPI", icon: "zap" },
      { label: "Pinecone", icon: "boxes" },
    ],
    rating: 5.0,
    reviews: 38,
    price: "179â‚¬",
    priceLabel: "Licence",
    category: "IA & Copilotes",
    templateType: "SaaS",
    access: "Premium",
    stacks: ["Next.js 15", "LangChain"],
    popularity: 88,
  },
  {
    id: "devtools-docs-blog-engine",
    name: "DevTools Docs & Blog Engine",
    description:
      "Le socle optimal pour vos documentations techniques d'API : rendu MDX ultra-rapide, recherche Algolia instantanÃ©e et rÃ©fÃ©rencement optimisÃ©.",
    image: "/images/catalogue/devtools-docs.png",
    tags: [
      { label: "Next.js 15", icon: "code" },
      { label: "MDX", icon: "file" },
      { label: "Algolia", icon: "search" },
      { label: "Contentlayer", icon: "layers" },
    ],
    rating: 4.85,
    reviews: 160,
    price: "0â‚¬",
    priceLabel: "Free",
    category: "Micro-services",
    templateType: "Documentation",
    access: "Gratuit",
    stacks: ["Next.js 15"],
    popularity: 85,
  },
];

