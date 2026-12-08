import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Conditions générales d'utilisation — NETERO",
  description:
    "Conditions générales d'utilisation de la plateforme NETERO : accès, comptes, licences des boilerplates, usage acceptable et responsabilités.",
};

const sections = [
  {
    title: "1. Objet",
    content: [
      "Les présentes conditions générales d'utilisation (« Conditions ») encadrent l'accès et l'utilisation de la plateforme NETERO (la « Plateforme »), accessible depuis le site web NETERO.",
      "NETERO propose un catalogue de boilerplates, des outils de téléchargement, une interface en ligne de commande (CLI) et des fonctionnalités de génération assistée par IA destinés à accélérer la création d'applications web.",
      "En créant un compte ou en utilisant la Plateforme, vous acceptez ces Conditions.",
    ],
  },
  {
    title: "2. Compte utilisateur",
    content: [
      "Certaines fonctionnalités nécessitent la création d'un compte (inscription, tableau de bord, favoris, projets, crédits, historique de générations, paramètres).",
      "Vous êtes responsable de l'exactitude des informations fournies et de la confidentialité de vos identifiants. Toute activité réalisée depuis votre compte est réputée effectuée par vous.",
      "Vous devez nous signaler rapidement tout accès non autorisé à votre compte via la page Support.",
    ],
  },
  {
    title: "3. Accès à la Plateforme et aux services",
    content: [
      "NETERO met à disposition, selon les fonctionnalités proposées : la consultation du catalogue, le téléchargement de boilerplates, l'utilisation de la CLI, la gestion de projets, le suivi des crédits et l'accès au générateur IA.",
      "Certaines fonctionnalités peuvent être gratuites, soumises à des crédits, ou liées à une offre payante/lifetime selon les informations affichées dans l'application.",
      "Nous nous efforçons d'assurer la disponibilité de la Plateforme, sans garantir une absence totale d'interruption, de maintenance ou d'erreur.",
    ],
  },
  {
    title: "4. Licence d'utilisation des boilerplates",
    content: [
      "Sous réserve du respect des présentes Conditions et des conditions de l'offre applicable, NETERO vous accorde une licence non exclusive et non transférable pour utiliser les boilerplates téléchargés dans vos projets personnels ou professionnels.",
      "Sauf mention contraire explicite sur un boilerplate, vous pouvez modifier le code pour vos besoins. Vous ne pouvez pas revendre, redistribuer, publier ou mettre à disposition le boilerplate brut (ou une copie substantielle) en tant que template/produit concurrent.",
      "Les éléments tiers inclus dans un boilerplate (bibliothèques, frameworks, polices, assets) restent soumis à leurs licences respectives.",
    ],
  },
  {
    title: "5. Générateur IA et crédits",
    content: [
      "Le générateur IA produit des résultats à partir des instructions que vous fournissez. Vous restez responsable de la vérification, des tests, de la sécurité et de la mise en production du code généré.",
      "Les générations peuvent consommer des crédits. Le solde, l'historique et les limites applicables sont affichés dans votre tableau de bord.",
      "Vous vous engagez à ne pas utiliser le générateur pour produire du contenu ou du code illégal, malveillant, frauduleux ou portant atteinte aux droits de tiers.",
    ],
  },
  {
    title: "6. Usage acceptable",
    content: [
      "Vous vous engagez à utiliser la Plateforme de manière loyale et conforme à la loi. Sont notamment interdits :",
      "• l'accès non autorisé aux systèmes, comptes ou données ;",
      "• la perturbation du service, l'extraction abusive, le contournement de limitations techniques ou de sécurité ;",
      "• l'utilisation de la Plateforme pour diffuser des malwares, spam, contenus illicites ou contrefaisants ;",
      "• la rétro-ingénierie ou l'exploitation de la Plateforme en dehors de ce que la loi autorise.",
    ],
  },
  {
    title: "7. Propriété intellectuelle",
    content: [
      "La Plateforme, sa marque, son design, ses textes, son interface et ses fonctionnalités (hors contenus tiers et projets de l'utilisateur) sont la propriété de NETERO ou de ses concédants.",
      "Vous conservez les droits sur vos projets, prompts et contenus que vous soumettez, dans les limites nécessaires au fonctionnement du service.",
    ],
  },
  {
    title: "8. Données personnelles",
    content: [
      "Le traitement des données personnelles est décrit dans notre Politique de confidentialité.",
    ],
    link: { href: "/politique-confidentialite", label: "Consulter la Politique de confidentialité" },
  },
  {
    title: "9. Disponibilité, maintenance et évolution",
    content: [
      "NETERO peut faire évoluer la Plateforme, ajouter, modifier ou retirer des fonctionnalités, boilerplates ou intégrations, notamment pour des raisons techniques, de sécurité ou d'amélioration du service.",
      "Des opérations de maintenance peuvent entraîner une indisponibilité temporaire.",
    ],
  },
  {
    title: "10. Limitation de responsabilité",
    content: [
      "La Plateforme et les boilerplates sont fournis « en l'état ». NETERO ne garantit pas que le code généré ou fourni sera exempt d'erreurs, adapté à un besoin particulier ou conforme à toutes vos obligations réglementaires.",
      "Dans la mesure permise par la loi applicable, NETERO ne pourra être tenu responsable des dommages indirects, pertes de données, pertes d'exploitation ou préjudices liés à l'utilisation ou à l'impossibilité d'utiliser la Plateforme.",
      "Vous êtes responsable de la sauvegarde, des tests et de la sécurisation de vos environnements et déploiements.",
    ],
  },
  {
    title: "11. Suspension et résiliation",
    content: [
      "Vous pouvez cesser d'utiliser la Plateforme à tout moment. Vous pouvez demander la suppression de votre compte via le support.",
      "En cas de violation des présentes Conditions, d'usage abusif ou de risque pour la sécurité, NETERO peut suspendre ou limiter l'accès à votre compte, après notification lorsque cela est raisonnablement possible.",
    ],
  },
  {
    title: "12. Droit applicable et contact",
    content: [
      "Les présentes Conditions sont régies par le droit applicable au lieu d'établissement de l'éditeur de la Plateforme, sous réserve des règles impératives de protection du consommateur éventuellement applicables.",
      "Pour toute question relative à ces Conditions, contactez-nous via la page Support.",
    ],
    link: { href: "/support", label: "Contacter le support" },
  },
];

export default function ConditionsUtilisationPage() {
  return (
    <div className="w-full bg-surface">
      <section className="px-gutter pt-space-xl pb-space-xl">
        <div className="max-w-4xl mx-auto">
          <p className="font-label-sm text-label-sm uppercase tracking-[0.12em] text-primary-text font-semibold">
            Légal
          </p>
          <h1 className="mt-space-sm font-headline-lg text-headline-lg md:text-display-sm text-on-surface font-bold tracking-tight">
            Conditions générales d&apos;utilisation
          </h1>
          <p className="mt-space-md font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
            Ces conditions définissent les règles d&apos;utilisation de NETERO, de ses boilerplates,
            de la CLI et des fonctionnalités de génération IA.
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
        </div>
      </section>
    </div>
  );
}
