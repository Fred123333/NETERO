import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Politique de confidentialité — NETERO",
  description:
    "Politique de confidentialité de NETERO : données collectées, finalités, conservation, sécurité et droits des utilisateurs.",
};

const sections = [
  {
    title: "1. Responsable du traitement",
    content: [
      "NETERO (« nous ») est responsable du traitement des données personnelles collectées lors de l'utilisation de la plateforme NETERO (site, tableau de bord, CLI, générateur IA et services associés).",
      "Pour toute question relative à vos données, vous pouvez nous contacter via la page Support.",
    ],
    link: { href: "/support", label: "Contacter le support" },
  },
  {
    title: "2. Données que nous collectons",
    content: [
      "Données de compte : adresse e-mail, nom, informations de profil que vous renseignez (avatar, préférences, paramètres).",
      "Données d'utilisation : projets créés, favoris, historique de générations, prompts soumis au générateur, paramètres de workspace, informations liées aux crédits/abonnement affichées dans l'application.",
      "Données techniques : informations nécessaires au fonctionnement et à la sécurité du service (journaux techniques, adresse IP, type d'appareil/navigateur, horodatages) collectées de manière standard par l'infrastructure.",
      "Données de support : informations que vous nous transmettez lorsque vous nous contactez.",
    ],
  },
  {
    title: "3. Pourquoi nous utilisons vos données",
    content: [
      "Fournir le service : création et gestion du compte, authentification, accès au tableau de bord, gestion des projets/favoris, téléchargement de boilerplates et exécution des fonctionnalités demandées.",
      "Gérer les fonctionnalités produit : historique des générations, consommation de crédits, personnalisation de l'interface et préférences.",
      "Sécurité et prévention des abus : détection d'activités anormales, protection des comptes, maintien de l'intégrité de la Plateforme.",
      "Amélioration du service : diagnostic des erreurs, mesure de performance et amélioration des fonctionnalités.",
      "Communication : réponses au support et informations importantes liées au service.",
    ],
  },
  {
    title: "4. Générateur IA et contenu soumis",
    content: [
      "Lorsque vous utilisez le générateur IA, les prompts et paramètres que vous fournissez sont traités pour produire le résultat demandé et pour assurer le fonctionnement du service (ex. historique, suivi des crédits).",
      "Ne soumettez pas de secrets sensibles (mots de passe, clés privées, données confidentielles non nécessaires) dans vos prompts.",
      "Vous restez responsable du contenu que vous soumettez et de l'usage du code généré.",
    ],
  },
  {
    title: "5. Partage des données",
    content: [
      "Nous ne vendons pas vos données personnelles.",
      "Nous pouvons partager certaines données avec des prestataires techniques strictement nécessaires au fonctionnement de NETERO (hébergement, base de données/authentification, infrastructure, outils de traitement), uniquement pour fournir le service.",
      "Nous pouvons également communiquer des informations si la loi l'exige ou pour protéger nos droits, la sécurité des utilisateurs et de la Plateforme.",
    ],
  },
  {
    title: "6. Conservation",
    content: [
      "Les données de compte sont conservées tant que votre compte est actif. Les données liées aux projets, favoris et historiques sont conservées pour vous fournir le service, jusqu'à suppression par vous ou suppression du compte.",
      "Les journaux techniques et de sécurité sont conservés pendant une durée limitée, proportionnée aux besoins de sécurité et de diagnostic.",
      "Nous pouvons conserver certaines informations lorsque la loi l'impose ou pour la défense de nos droits (ex. prévention de fraude).",
    ],
  },
  {
    title: "7. Sécurité",
    content: [
      "Nous mettons en œuvre des mesures techniques et organisationnelles raisonnables pour protéger vos données (contrôles d'accès, isolation des comptes, mesures de sécurité de l'infrastructure).",
      "Aucun système n'étant totalement sécurisé, nous vous recommandons d'utiliser un mot de passe robuste et de protéger vos identifiants et clés API.",
    ],
  },
  {
    title: "8. Vos droits",
    content: [
      "Selon votre localisation, vous pouvez disposer de droits d'accès, de rectification, d'effacement, d'opposition, de limitation et de portabilité de vos données.",
      "Vous pouvez modifier certaines informations directement depuis votre compte (profil/paramètres). Pour exercer vos droits ou demander la suppression de votre compte, contactez-nous via le support.",
    ],
    link: { href: "/support", label: "Exercer mes droits / contacter le support" },
  },
  {
    title: "9. Cookies et stockage local",
    content: [
      "NETERO utilise des mécanismes de stockage strictement nécessaires au fonctionnement du service, notamment pour maintenir votre session, mémoriser certaines préférences (ex. thème) et assurer la sécurité.",
      "Vous pouvez configurer votre navigateur pour refuser certains cookies/stockages, mais cela peut dégrader ou empêcher le fonctionnement de la Plateforme.",
    ],
  },
  {
    title: "10. Modifications de cette politique",
    content: [
      "Nous pouvons mettre à jour cette politique pour refléter l'évolution du service ou des exigences légales. La date de dernière mise à jour indique la version en vigueur.",
    ],
  },
];

export default function PolitiqueConfidentialitePage() {
  return (
    <div className="w-full bg-surface">
      <section className="px-gutter pt-space-xl pb-space-xl">
        <div className="max-w-4xl mx-auto">
          <p className="font-label-sm text-label-sm uppercase tracking-[0.12em] text-primary-text font-semibold">
            Légal
          </p>
          <h1 className="mt-space-sm font-headline-lg text-headline-lg md:text-display-sm text-on-surface font-bold tracking-tight">
            Politique de confidentialité
          </h1>
          <p className="mt-space-md font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
            Cette politique explique quelles données NETERO collecte, pourquoi, et comment vous
            pouvez les contrôler.
          </p>
          <p className="mt-space-sm font-body-sm text-body-sm text-on-surface-variant">
            Dernière mise à jour : 8 décembre 2026
          </p>

          <div className="mt-space-xl space-y-space-lg">
            {sections.map((section) => (
              <article
                key={section.title}
                className="rounded-xl border border-outline-variant/20 bg-surface-container-low p-space-lg"
              >
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                  {section.title}
                </h2>
                <div className="mt-space-sm space-y-3">
                  {section.content.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="font-body-md text-body-md text-on-surface-variant leading-relaxed"
                    >
                      {paragraph}
                    </p>
                  ))}
                  {"link" in section && section.link ? (
                    <Link
                      href={section.link.href}
                      className="inline-flex font-label-md text-label-md text-primary-text hover:underline"
                    >
                      {section.link.label}
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>

          <p className="mt-space-xl font-body-sm text-body-sm text-on-surface-variant">
            Voir aussi les{" "}
            <Link href="/conditions-utilisation" className="text-primary-text hover:underline">
              Conditions générales d&apos;utilisation
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
