import { boilerplates } from "@/lib/data/boilerplates";
import { catalogueBoilerplates } from "@/lib/data/catalogue";
import { plans } from "@/lib/data/pricing";

function formatPlans() {
  return plans
    .map((plan) => {
      const features = plan.features.map((feature) => `- ${feature}`).join("\n");
      return `${plan.name} — ${plan.price} ${plan.priceSuffix}\n${plan.description}\n${features}`;
    })
    .join("\n\n");
}

function formatBoilerplates() {
  return boilerplates
    .map((item) => `- ${item.name} — ${item.badge === "FREE" ? "Free" : "Premium"} — ${item.price} — ${item.description}`)
    .join("\n");
}

function formatCatalogue() {
  return catalogueBoilerplates
    .map((item) => `- ${item.name} — ${item.access} — ${item.price} (${item.priceLabel}) — ${item.description}`)
    .join("\n");
}

export const neteroKnowledge = `NETERO est une plateforme pour développeurs qui rassemble des boilerplates Next.js et un générateur de projets IA. Les pages publiques sont l'accueil, la page fonctionnalités, le catalogue /boilerplates et les fiches /boilerplates/[id].

Présentation et fonctionnement :
- La landing présente NETERO comme une plateforme tout-en-un pour expédier des SaaS plus rapidement.
- Le parcours affiché comporte trois étapes : choisir une stack, générer avec l'agent IA, puis déployer.
- Les textes marketing mentionnent Next.js 15, Turbopack et React 19 RC, mais le code de cette application utilise actuellement Next.js 16.4.5 et React 19.3.0. Ne présente pas Next.js 15 comme la version réellement installée.
- Les pages publiques intègrent un catalogue, des tarifs, une FAQ, un header, un footer et un assistant flottant.

Fonctionnalités visibles dans l'application :
- Authentification Supabase : inscription, connexion, mot de passe oublié et réinitialisation.
- Connexion OAuth Google et GitHub via Supabase, quand ces providers sont configurés dans Supabase.
- Espace client /dashboard avec projets, favoris, historique, abonnement, compte, préférences, CLI et générateur IA.
- Administration /admin avec utilisateurs, abonnements, paiements, boilerplates, projets, statistiques, notifications et moteur IA.
- Thème clair/sombre, navigation responsive et widget de chat public.

Boilerplates affichés sur la landing :
${formatBoilerplates()}

Boilerplates affichés dans le catalogue public :
${formatCatalogue()}

La landing et le catalogue affichent des listes différentes. Les textes marketing mentionnent « 14 boilerplates », mais le catalogue statique contient actuellement ${catalogueBoilerplates.length} entrées. Ne dis pas que 14 boilerplates sont disponibles sans préciser que c'est une affirmation marketing.

Formules affichées sur la page tarifs :
${formatPlans()}

Le catalogue classe aussi les boilerplates en accès Gratuit, Premium ou Bundle.

Abonnements et paiements :
- Les formules ci-dessus sont affichées publiquement avec leurs prix.
- Les boutons des cartes tarifaires et le bouton « Débloquer le Boilerplate » sont présents dans l'interface, mais aucun checkout Stripe ou autre prestataire de paiement n'est branché dans cette version du code.
- L'espace client affiche un abonnement, des crédits IA et des factures enregistrées dans Supabase.
- L'administration permet de consulter et d'enregistrer des paiements dans Supabase, mais aucun SDK de paiement n'est intégré.
- La FAQ affiche une garantie de remboursement sous 14 jours ; présente-la uniquement comme une information affichée sur le site, pas comme un processus automatisé.

Téléchargement et utilisation des boilerplates :
- Les fiches publiques affichent une commande CLI copiable, par exemple « npx netero-cli clone saas-ai-copilot » pour SaaS AI Copilot Starter.
- Le bouton de déblocage est une interface sans action de paiement ou de téléchargement connectée dans cette version.
- Les fiches affichent des prix Solo et Agence, une licence, des fonctionnalités et une compatibilité de déploiement ; ne promets pas un accès réel à un repo privé.

Générateur de projets IA :
- Le générateur est accessible depuis /dashboard/generateur et nécessite un compte connecté.
- L'utilisateur décrit un projet, choisit une architecture et associe éventuellement un projet existant.
- Le formulaire enregistre la demande dans l'historique via Supabase ; aucune génération de code réelle n'est câblée dans cette version du code.
- Les architectures affichées sont SaaS B2B Multi-Tenant, E-commerce Headless, IA & Copilote Agentic et API & Micro-services.
- Les générations sont présentées comme dépendantes du solde de crédits dans l'espace client.

Comptes :
- La création de compte se fait sur /inscription, la connexion sur /connexion.
- Les pages /mot-de-passe-oublie et /reinitialisation gèrent la récupération du mot de passe.
- Les comptes sont gérés par Supabase Auth avec des profils, rôles, permissions, préférences et crédits.
- Les administrateurs disposent d'un espace /admin réservé au rôle admin.

Limites importantes :
- Ne confirme pas des intégrations ou garanties qui ne sont pas visibles dans le code.
- Ne donne pas de prix qui ne figure pas dans les formules ou les fiches ci-dessus.
- Ne promets pas de téléchargement, de paiement, de déploiement automatique ni de génération de code effective.
- Si une information n'est pas dans cette base, réponds que tu ne peux pas la confirmer.`;
