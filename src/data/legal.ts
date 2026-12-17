import { APP_VERSION } from '../version';

export interface LegalTab {
  id: 'license' | 'credits' | 'disclaimer' | 'privacy';
  titleKey: string;
  icon: string;
  blocks: { heading?: string; body: string }[];
}

export const LEGAL_TABS: LegalTab[] = [
  {
    id: 'license',
    titleKey: 'tabLicense',
    icon: '📜',
    blocks: [
      {
        heading: 'Licence MIT — texte français (traduction de courtoisie)',
        body: 'Copyright (c) 2026 David HARPUTOGLU — Kervan, Simulateur de Transport & Logistique.\n\nPar la présente, il est accordé gratuitement à toute personne obtenant une copie de ce logiciel et des fichiers de documentation associés (le « Logiciel ») la permission d’utiliser le Logiciel sans restriction, y compris sans limitation les droits d’utiliser, copier, modifier, fusionner, publier, distribuer, sous-licencier et/ou vendre des copies du Logiciel, et d’autoriser les personnes auxquelles le Logiciel est fourni à faire de même, aux conditions suivantes :\n\nL’avis de droit d’auteur ci-dessus et le présent avis de permission doivent être inclus dans toutes les copies ou parties substantielles du Logiciel.\n\nLE LOGICIEL EST FOURNI « EN L’ÉTAT », SANS GARANTIE D’AUCUNE SORTE, EXPRESSE OU IMPLICITE, Y COMPRIS MAIS SANS S’Y LIMITER LES GARANTIES DE QUALITÉ MARCHANDE, D’ADÉQUATION À UN USAGE PARTICULIER ET D’ABSENCE DE CONTREFAÇON. EN AUCUN CAS LES AUTEURS OU LES TITULAIRES DES DROITS D’AUTEUR NE POURRONT ÊTRE TENUS RESPONSABLES DE TOUTE RÉCLAMATION, DOMMAGE OU AUTRE RESPONSABILITÉ, QUE CE SOIT DANS LE CADRE D’UN CONTRAT, D’UN DÉLIT OU AUTRE, DÉCOULANT DU LOGICIEL OU DE SON UTILISATION OU D’AUTRES MANIPULATIONS DU LOGICIEL.\n\nLa version anglaise de la licence MIT fait foi en cas de divergence d’interprétation.',
      },
    ],
  },
  {
    id: 'credits',
    titleKey: 'tabCredits',
    icon: '🏆',
    blocks: [
      {
        heading: 'Auteur & crédits',
        body: `Kervan est conçu et développé par David HARPUTOGLU, avec l’aide d’outils d’intelligence artificielle (IA).\n\nContact : kasparof57@gmail.com\nDépôt GitHub : https://github.com/davidharputoglu/kervan\nVersion ${APP_VERSION}.`,
      },
      {
        heading: 'Hommage à OpenTTD et Transport Tycoon',
        body: 'Kervan est un hommage affectueux à Transport Tycoon (Chris Sawyer, 1994) et à OpenTTD, son portage libre et open source. Nous remercions la communauté OpenTTD pour ses décennies de passion : ses graphismes, ses sons et ses cartes ne sont pas réutilisés ici. Tous les éléments visuels de Kervan sont générés par le code de l’application.',
      },
      {
        heading: 'Technologies',
        body: 'React, TypeScript, Vite, Tailwind CSS et Three.js. Les effets sonores sont synthétisés en direct avec la Web Audio API, sans fichier audio externe. Les portraits du PDG sont dessinés en SVG vectoriel. Le graphisme des véhicules est inspiré de modèles historiques réels (vapeur, TGV, Concorde, SRN4…) mais reste stylisé.',
      },
    ],
  },
  {
    id: 'disclaimer',
    titleKey: 'tabDisclaimer',
    icon: '⚖️',
    blocks: [
      {
        heading: 'Avertissement',
        body: 'Ce logiciel est fourni à titre de divertissement et d’apprentissage. Les données économiques, horaires, vitesses et prix sont simplifiés et ne reflètent pas la réalité. Aucune garantie n’est offerte quant à l’exactitude des informations.',
      },
      {
        heading: 'Marques et noms',
        body: 'Transport Tycoon est une marque de ses propriétaires respectifs. OpenTTD est un projet indépendant. Kervan n’est affilié ni à Chris Sawyer, ni à l’équipe OpenTTD, ni à aucun constructeur ou transporteur cité. Les noms de véhicules historiques (TGV, Concorde, DC-3, etc.) sont utilisés de façon descriptive et évocatrice.',
      },
    ],
  },
  {
    id: 'privacy',
    titleKey: 'tabPrivacy',
    icon: '🔒',
    blocks: [
      {
        heading: 'Vie privée',
        body: 'Kervan fonctionne entièrement dans votre navigateur. Aucune donnée n’est envoyée à un serveur. Aucun compte, aucun traceur publicitaire, aucune analyse d’audience.',
      },
      {
        heading: 'Stockage local',
        body: 'Vos parties sauvegardées, vos thèmes personnalisés et vos paramètres sont enregistrés dans le stockage local de votre navigateur (localStorage). Vous pouvez les effacer à tout moment en supprimant les données du site dans votre navigateur, ou depuis l’écran de chargement pour les sauvegardes.',
      },
    ],
  },
];
