export interface Plan {
  id: string;
  name: string;
  price: string;
  priceSuffix: string;
  description: string;
  features: string[];
  cta: string;
  highlighted?: boolean;
  ribbon?: string;
}

export const plans: Plan[] = [
  {
    id: "free",
    name: "Community Free",
    price: "0 â‚¬",
    priceSuffix: "/ pour toujours",
    description:
      "Pour tester la mÃ©canique et construire de petits prototypes personnels.",
    features: [
      "3 boilerplates open-source complets",
      "CLI basique de scaffolding local",
      "Documentation technique publique",
      "AccÃ¨s Ã  la communautÃ© Discord",
    ],
    cta: "Cloner le starter gratuit",
  },
  {
    id: "monthly",
    name: "Pro Mensuel",
    price: "29 â‚¬",
    priceSuffix: "/ mois",
    description:
      "L'accÃ¨s complet Ã  tous les boilerplates et au gÃ©nÃ©ratFCFA IA, sans engagement.",
    features: [
      "AccÃ¨s aux 14 boilerplates actuels",
      "GÃ©nÃ©ratFCFA d'applications IA illimitÃ©",
      "Modules entreprise (SAML, Stripe Connect)",
      "Mises Ã  jour continues",
      "Support Discord prioritaire",
      "RÃ©siliable Ã  tout moment",
    ],
    cta: "S'abonner au mensuel",
    highlighted: true,
    ribbon: "FLEXIBLE â€¢ SANS ENGAGEMENT",
  },
  {
    id: "lifetime",
    name: "Pro All-Access",
    price: "299 â‚¬",
    priceSuffix: "/ paiement unique",
    description:
      "Tout ce dont un indÃ©pendant ou une Ã©quipe a besoin pour dominer son marchÃ©.",
    features: [
      "AccÃ¨s Ã  l'intÃ©gralitÃ© des 14 boilerplates actuels et Ã  venir",
      "GÃ©nÃ©ratFCFA d'applications IA illimitÃ© via CLI & Hub web",
      "Modules entreprise : SAML SSO, Stripe Connect, multi-orgs",
      "Mises Ã  jour de code garanties Ã  vie (Next.js 16, React 19)",
      "Canal privÃ© de support dÃ©diÃ© et revues d'architecture",
      "Licence Ã  vie, paiement unique",
    ],
    cta: "Obtenir l'accÃ¨s Ã  vie",
  },
];
