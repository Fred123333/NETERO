export interface GalleryItem {
  src: string;
  alt: string;
  caption: string;
  thumbLabel: string;
}

export interface Feature {
  icon:
    | "stream"
    | "payments"
    | "lock"
    | "database"
    | "palette"
    | "monitoring";
  title: string;
  description: string;
}

export interface CodeTreeLine {
  type: "folder" | "file";
  depth: number;
  name: string;
  comment: string;
  bold?: boolean;
}

export interface CodeTreeSpec {
  root: string;
  badge?: string;
  lines: CodeTreeLine[];
}

export interface ArchitectureSpec {
  title: string;
  body: string;
  diagram: string;
}

export interface DocumentationSpec {
  title: string;
  body: string;
  note: string;
}

export interface ChangelogSpec {
  version: string;
  date: string;
  items: string[];
}

export interface BoilerplateDetail {
  id: string;
  name: string;
  version: string;
  lastUpdate: string;
  license: string;
  subtitle: string;
  frameworkTag?: string;
  gallery: GalleryItem[];
  features: Feature[];
  stack: { label: string; value: string }[];
  priceSolo: number;
  priceAgency: number;
  cliCommand: string;
  downloadUrl: string;
  repoUrl: string;
  /** Nom exact de l'archive GitHub (ex. "BookShelf.zip"). */
  archiveName?: string;
  architecture?: ArchitectureSpec;
  documentation?: DocumentationSpec;
  changelog?: ChangelogSpec;
  codeTree?: CodeTreeSpec;
}

export const boilerplateDetails: Record<string, BoilerplateDetail> = {
  "bookshelf-ebook-store": {
    id: "bookshelf-ebook-store",
    name: "BookShelf — Bibliothèque E-books",
    version: "v1.0.0",
    lastUpdate: "Publié récemment",
    license: "Licence Open Source",
    subtitle:
      "Landing page e-commerce clé en main pour vendre des e-books : catalogue filtrable par genre, fiches produits, panier et paiement sécurisé via Lygos. Une base propre et responsive pour lancer une boutique de livres numériques en quelques minutes.",
    frameworkTag: "Next.js App Router",
    gallery: [
      {
        src: "/images/catalogue/bookshelf/bookshelf-home.png",
        alt: "BookShelf — page d'accueil et catalogue d'e-books",
        caption: "Page d'accueil : hero, catalogue d'e-books et filtres par genre",
        thumbLabel: "Accueil",
      },
      {
        src: "/images/catalogue/bookshelf/bookshelf-categories.png",
        alt: "BookShelf — boutique et filtres par catégorie",
        caption: "Boutique : catégories, grille de livres et achat direct via Lygos",
        thumbLabel: "Boutique",
      },
      {
        src: "/images/catalogue/bookshelf/bookshelf-about.png",
        alt: "BookShelf — page à propos",
        caption: "À propos : mission, engagement et avantages de la boutique",
        thumbLabel: "À propos",
      },
    ],
    features: [
      {
        icon: "stream",
        title: "Landing page Next.js",
        description:
          "Structure App Router avec sections hero, catalogue, à propos et footer. Composants réutilisables et rendu serveur pour un chargement rapide.",
      },
      {
        icon: "payments",
        title: "Paiement Lygos intégré",
        description:
          "Chaque livre pointe vers un lien de paiement Lygos sécurisé. Remplacez simplement les liens par vos propres produits pour encaisser immédiatement.",
      },
      {
        icon: "database",
        title: "Catalogue filtrable",
        description:
          "Grille de livres alimentée par un tableau de données typé, avec filtres par genre (romance, SF, fantasy, histoire) et affichage responsive.",
      },
      {
        icon: "palette",
        title: "Design responsive",
        description:
          "Interface claire et minimaliste en Tailwind CSS, pensée mobile-first avec couvertures, badges de prix et boutons d'achat accessibles.",
      },
      {
        icon: "lock",
        title: "Achat sécurisé",
        description:
          "Paiements traités par Lygos, sans stocker de données bancaires dans l'application. Les liens s'ouvrent dans un nouvel onglet avec protection rel.",
      },
      {
        icon: "monitoring",
        title: "SEO & performance",
        description:
          "Métadonnées optimisées, images lazy-loadées via next/image et HTML sémantique pour un bon référencement des fiches et du catalogue.",
      },
    ],
    stack: [
      { label: "Runtime", value: "Node.js 20+" },
      { label: "Framework", value: "Next.js (App Router)" },
      { label: "UI", value: "Tailwind CSS & Lucide" },
      { label: "Paiement", value: "Lygos" },
    ],
    priceSolo: 0,
    priceAgency: 0,
    cliCommand: "npx netero-cli install BookShelf",
    downloadUrl:
      "https://github.com/Fred123333/Templates/raw/main/templates/BookShelf.zip",
    repoUrl: "https://github.com/Fred123333/Templates/tree/main/templates",
    archiveName: "BookShelf",
    architecture: {
      title: "Architecture d'une boutique de livres numériques",
      body: "La page d'accueil est rendue côté serveur par Next.js puis hydratée côté client pour les filtres de catégories et le panier. Les livres proviennent d'une source de données typée, et chaque bouton d'achat redirige vers un lien de paiement Lygos. Aucune donnée bancaire ne transite par l'application.",
      diagram: `Visiteur ──► Landing Page (SSR Next.js)
                 ├──► Catalogue filtrable (client state)
                 └──► Bouton Acheter ──► Lygos Checkout (paiement sécurisé)`,
    },
    documentation: {
      title: "Guide de démarrage rapide",
      body: "Téléchargez l'archive depuis GitHub ou clonez-la avec la CLI NETERO, puis installez les dépendances et lancez le serveur de développement. Personnalisez le tableau des livres et remplacez les liens Lygos par vos propres produits.",
      note: "Fichiers clés : app/page.tsx, components/, lib/books.ts et public/ pour les couvertures.",
    },
    changelog: {
      version: "1.0.0",
      date: "Version initiale",
      items: [
        "Landing page responsive avec hero, catalogue et footer.",
        "Filtres par genre et grille de produits réutilisable.",
        "Intégration des liens de paiement Lygos.",
        "Métadonnées SEO et images optimisées avec next/image.",
      ],
    },
    codeTree: {
      root: "bookshelf/",
      badge: "Next.js + Tailwind",
      lines: [
        { type: "folder", depth: 0, name: "app/", comment: "App Router, page d'accueil et mise en page", bold: true },
        { type: "file", depth: 1, name: "page.tsx", comment: "Hero, catalogue filtrable et footer" },
        { type: "file", depth: 1, name: "layout.tsx", comment: "Métadonnées SEO et polices" },
        { type: "folder", depth: 0, name: "components/", comment: "Header, cartes de livres, filtres", bold: true },
        { type: "file", depth: 1, name: "book-card.tsx", comment: "Carte produit avec prix et bouton Lygos" },
        { type: "file", depth: 1, name: "category-filter.tsx", comment: "Filtres par genre" },
        { type: "folder", depth: 0, name: "lib/", comment: "Source de données et helpers", bold: true },
        { type: "file", depth: 1, name: "books.ts", comment: "Catalogue typé des e-books" },
        { type: "folder", depth: 0, name: "public/", comment: "Couvertures et assets statiques", bold: true },
      ],
    },
  },
  "saas-ai-copilot": {
    id: "saas-ai-copilot",
    name: "SaaS AI Copilot Starter",
    version: "v3.2.0",
    lastUpdate: "Dernière màj hier",
    license: "Licence Commerciale Illimitée",
    subtitle:
      "L'architecture clé en main pour lancer un assistant IA monétisable avec streaming LLM, authentification et facturation Stripe. Conçu pour le déploiement immédiat en production.",
    frameworkTag: "Next.js 15 App Router",
    gallery: [
      {
        src: "/images/boilerplate-saas-ai.png",
        alt: "Dashboard SaaS AI Copilot Preview",
        caption: "Dashboard Actif : Workspace IA avec multi-modèles & streaming",
        thumbLabel: "Tableau de bord",
      },
      {
        src: "/images/boilerplate-saas-ai.png",
        alt: "Paramètres Facturation",
        caption: "Console de gestion d'abonnements Stripe, facturation et crédits mensuels",
        thumbLabel: "Facturation Stripe",
      },
      {
        src: "/images/boilerplate-saas-ai.png",
        alt: "Console Admin",
        caption: "Console d'administration multitenant, observabilité LLM et gestion des prompts",
        thumbLabel: "Console Admin",
      },
    ],
    features: [
      {
        icon: "stream",
        title: "Streaming SSE OpenAI & Claude",
        description:
          "Support complet de l'AI SDK Vercel avec rendu progressif en tokens, reconnexion automatique et fallback multi-modèles (GPT-4o, Claude 3.5 Sonnet).",
      },
      {
        icon: "payments",
        title: "Abonnements & Crédits Stripe",
        description:
          "Système de facturation récurrente, portail client préconfiguré, webhooks idempotents et rechargement de packs de tokens d'inférence.",
      },
      {
        icon: "lock",
        title: "Auth OAuth & Magic Links",
        description:
          "Authentification ultra-robuste avec NextAuth / Auth.js v5. Intégration GitHub, Google, email sans mot de passe et sessions chiffrées JWT.",
      },
      {
        icon: "database",
        title: "PostgreSQL & Migrations Prisma",
        description:
          "Schéma multitenant optimisé pour Supabase et Neon, relation organisationnelle, indexation vectorielle pgvector prête pour RAG.",
      },
      {
        icon: "palette",
        title: "Design System & Mode Sombre",
        description:
          "Composants Shadcn/UI personnalisés avec thématique Obsidian et dorures précises. Toggle ultra-rapide sans flash de contenu via Tailwind.",
      },
      {
        icon: "monitoring",
        title: "Analytics Intégrés & SEO",
        description:
          "Métriques OpenPanel / PostHog, génération dynamique d'images Open Graph, sitemap automatisé et conformité Core Web Vitals à 99+.",
      },
    ],
    stack: [
      { label: "Runtime", value: "Node.js 20+ LTS" },
      { label: "Framework", value: "Next.js 15 (Turbopack)" },
      { label: "Langage & UI", value: "React 19 & TS 5.6" },
      { label: "Base & ORM", value: "Prisma & Supabase" },
    ],
    priceSolo: 149,
    priceAgency: 299,
    cliCommand: "npx netero-cli install saas-ai-copilot",
    downloadUrl:
      "https://github.com/Fred123333/Templates/raw/main/templates/saas-ai-copilot.zip",
    repoUrl: "https://github.com/Fred123333/Templates/tree/main/templates",
    archiveName: "saas-ai-copilot",
  },
};
