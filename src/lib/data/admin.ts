export type AdminTone = "success" | "warning" | "danger" | "info" | "neutral";

export interface AdminKpi {
  label: string;
  value: string;
  hint?: string;
  trend?: "up" | "down" | "flat";
  icon?: string;
}

export interface AdminUser {
  id: string;
  name: string;
  initials: string;
  handle: string;
  role: string;
  email: string;
  plan: string;
  projects: number;
  joined: string;
  status: "Actif" | "Suspendu" | "En attente";
  twoFA: boolean;
  suspended?: boolean;
  gradient: string;
}

export interface LiveEvent {
  id: string;
  title: string;
  detail: string;
  time: string;
  kind: "user" | "payment" | "generation" | "key" | "subscription";
}

export interface RecentSubscription {
  client: string;
  email: string;
  plan: string;
  amount: string;
  date: string;
  status: "Actif" | "En attente";
}

export interface LicenseRow {
  id: string;
  client: string;
  email: string;
  plan: string;
  seats: string;
  license: string;
  start: string;
  end: string;
  amount: string;
  status: "Actif" | "Expiré" | "Annulé";
}

export interface PaymentRow {
  id: string;
  client: string;
  email: string;
  product: string;
  amount: string;
  method: string;
  date: string;
  status: "Réussi" | "Litige" | "Échoué";
}

export interface AdminBoilerplate {
  id: string;
  title: string;
  repo: string;
  category: string;
  stack: string[];
  version: string;
  tag: string;
  price: string;
  status: "Publié" | "Brouillon" | "Dépublié";
  clones: string;
  thumbnail: string;
}

export interface AiModel {
  id: string;
  name: string;
  engine: string;
  runtime: string;
  inputCost: string;
  outputCost: string;
  status: "En ligne" | "Dégradé" | "Hors ligne";
  uptime: string;
  fallback: string;
  enabled: boolean;
}

export interface AiConsumer {
  user: string;
  email: string;
  org: string;
  plan: string;
  projects: string;
  credits: string;
  perProject: string;
  success: string;
  last: string;
  pipeline: string;
}

export interface AdminProject {
  id: string;
  name: string;
  user: string;
  org: string;
  stack: string;
  status: "Déployé" | "Build" | "Échec";
  date: string;
  credits: number;
}

export interface AdminNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: AdminTone;
  read: boolean;
  category: "Système" | "Paiement" | "Sécurité" | "IA";
}

export interface AdminReport {
  id: string;
  title: string;
  generated: string;
  size: string;
  status: string;
}

export interface SignupPoint {
  label: string;
  inscriptions: number;
  actifs: number;
}

export interface MrrPoint {
  label: string;
  mrr: number;
}

export interface RevenuePoint {
  label: string;
  mrr: number;
  volume: number;
}

export interface EvolutionPoint {
  label: string;
  cumules: number;
  actifs: number;
}

export interface ProjectionPoint {
  label: string;
  reel: number | undefined;
  projection: number | undefined;
}

export interface MixPoint {
  name: string;
  jobs: number;
  clones: number;
}

export interface LicenseInspection {
  holder: string;
  email: string;
  verified: string;
  stripe: string;
  activationKey: string;
  hash: string;
  machines: string;
  gateway: string;
  heartbeat: string;
  aiGeneration: string;
  cli: { command: string; result: string }[];
}
