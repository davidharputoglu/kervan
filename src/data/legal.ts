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
        body: 'Copyright (c) 2026 David HARPUTOGLU — Kervan, Simulateur de Transport & Logistique.\n\nPar la présente, il est accordé gratuitement à toute personne obtenant une copie de ce logiciel et des fichiers de documentation associés (le « Logiciel ») la permission d’utiliser le Logiciel sans restriction, y compris sans limitation les droits d’utiliser, copier, modifier, fusionner, publier, distribuer, sous-licencier et/ou vendre des copies du Logiciel, et d’autoriser les personnes auxquelles le Logiciel est fourni à faire de même, aux conditions suivantes :\n\nL’avis de droit d’auteur ci-dessus et le présent avis de permission doivent être inclus dans toutes les copies ou parties substantielles du Logiciel.\n\nLE LOGICIEL EST FOURNI « EN L’ÉTAT », SANS GARANTIE D’AUCUNE SORTE, EXPRESSE OU IMPLICITE, Y COMPRIS MAIS SANS S’Y LIMITER LES GARANTIES DE QUALITÉ MARCHANDE, D’ADÉQUATION À UN USAGE PARTICULIER ET D’ABSENCE DE CONTREFAÇON. EN AUCUN CAS LES AUTEURS OU LES TITULAIRES DES DROITS D’AUTEUR NE POURRONT ÊTRE TENUS RESPONSABLES DE TOUTE RÉCLAMATION, DOMMAGE OU AUTRE RESPONSABILITÉ, QUE CE SOIT DANS LE CADRE D’UN CONTRAT, D’UN DÉLIT OU AUTRE, DÉCOULANT DU LOGICIEL OU DE SON UTILISATION OU D’AUTRES MANIPULATIONS DU LOGICIEL.\n\nLa version anglaise de la licence MIT fait foi en cas de divergence d’interprétation. Le texte complet en anglais se trouve dans le fichier LICENSE du dépôt.',
      },
      {
        heading: 'Auteur et version',
        body: `Kervan ${APP_VERSION} — Copyright (c) 2026 David HARPUTOGLU. Conçu et développé par David HARPUTOGLU avec l’aide d’outils d’intelligence artificielle (IA). Contact : kasparof57@gmail.com — https://github.com/davidharputoglu/kervan`,
      },
      {
        heading: 'Logiciels tiers',
        body: 'Kervan utilise des composants libres et open source : React (MIT), Three.js (MIT), Vite (MIT), Tailwind CSS (MIT) et, pour l’application de bureau, Electron (MIT), electron-builder (MIT) et leurs dépendances. Leurs licences respectives restent en vigueur ; les textes sont fournis avec les fichiers sources et les paquets d’installation.',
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
        body: `Kervan est conçu et développé par David HARPUTOGLU, avec l’aide d’outils d’intelligence artificielle (IA).\n\nContact : kasparof57@gmail.com\nDépôt GitHub : https://github.com/davidharputoglu/kervan\nVersion ${APP_VERSION} — Licence MIT.`,
      },
      {
        heading: 'Aide à la création',
        body: 'Le code, les textes, les traductions et une partie des données de jeu ont été préparés avec l’assistance d’outils d’IA, sous la direction et la responsabilité de l’auteur. Les traductions vers les langues minoritaires peuvent contenir des maladresses ; les corrections sont bienvenues à kasparof57@gmail.com.',
      },
      {
        heading: 'Hommage à OpenTTD et Transport Tycoon',
        body: 'Kervan est un hommage affectueux à Transport Tycoon (Chris Sawyer, 1994) et à OpenTTD, son portage libre et open source. Nous remercions la communauté OpenTTD pour ses décennies de passion : ses graphismes, ses sons et ses cartes ne sont pas réutilisés ici. Tous les éléments visuels de Kervan sont générés par le code de l’application.',
      },
      {
        heading: 'Technologies',
        body: 'React, TypeScript, Vite, Tailwind CSS et Three.js. Les effets sonores sont synthétisés en direct avec la Web Audio API, sans fichier audio externe. Les portraits du PDG sont dessinés en SVG vectoriel. Le graphisme des véhicules est inspiré de modèles historiques réels (vapeur, TGV, Concorde, SRN4…) mais reste stylisé. Les icônes et illustrations sont générées par le code du jeu.',
      },
    ],
  },
  {
    id: 'disclaimer',
    titleKey: 'tabDisclaimer',
    icon: '⚖️',
    blocks: [
      {
        heading: 'Avertissement — jeu fourni « en l’état »',
        body: 'Kervan est un jeu vidéo de divertissement et un outil d’apprentissage, fourni « en l’état », sans garantie expresse ou implicite de fonctionnement, de disponibilité ou d’adéquation à un usage particulier. Les données économiques, les horaires, les vitesses, les prix, les cargaisons et les capacités sont simplifiés et ne reflètent pas la réalité. L’auteur ne peut être tenu responsable d’une perte de sauvegarde, d’une perte de données, d’une interruption d’activité ou d’un dommage indirect lié à l’utilisation ou à l’impossibilité d’utiliser le logiciel.',
      },
      {
        heading: 'Contenu assisté par intelligence artificielle',
        body: 'Des parties du code, des textes, des traductions et des données ont été rédigées avec l’aide d’outils d’IA. Malgré les vérifications, des erreurs, des inexactitudes ou des traductions imparfaites peuvent subsister. Elles n’ont pas de valeur contractuelle. Vous pouvez les signaler à kasparof57@gmail.com.',
      },
      {
        heading: 'Marques et noms',
        body: 'Transport Tycoon est une marque de ses propriétaires respectifs. OpenTTD est un projet indépendant. Kervan n’est affilié ni à Chris Sawyer, ni à l’équipe OpenTTD, ni à aucun constructeur ou transporteur cité. Les noms de véhicules historiques (TGV, Concorde, DC-3, etc.) et les noms de marques sont utilisés de façon descriptive et évocatrice ; toutes les autres marques citées appartiennent à leurs propriétaires respectifs.',
      },
      {
        heading: 'Liens externes',
        body: 'Le jeu peut contenir des liens vers GitHub. L’auteur n’est pas responsable du contenu de sites externes ni des conditions d’utilisation de services tiers.',
      },
      {
        heading: 'Langue',
        body: 'Cette page de mentions légales est rédigée en français. Les traductions éventuelles sont fournies à titre informatif ; le texte français fait foi.',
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
        body: 'Kervan ne demande aucun compte et ne collecte aucune donnée personnelle. Aucune donnée n’est envoyée à un serveur : le jeu fonctionne hors ligne. Aucun traceur publicitaire, aucune analyse d’audience et aucune pub.',
      },
      {
        heading: 'Stockage local',
        body: 'Vos parties sauvegardées, vos thèmes personnalisés et vos paramètres sont enregistrés uniquement dans le stockage local de votre navigateur (localStorage) ou, dans l’application de bureau, dans le dossier de données local de l’application (~/.config/Kervan sous Linux, %APPDATA%\\Kervan sous Windows). Vous pouvez effacer les sauvegardes depuis l’écran de chargement, ou depuis l’onglet « Données & réglages » des paramètres.',
      },
      {
        heading: 'Application de bureau (Electron)',
        body: 'La version de bureau utilise Electron (Chromium). Elle fonctionne hors ligne et n’effectue pas de relevé d’utilisation. Les mises à jour se font manuellement à partir de la page GitHub Releases du projet.',
      },
    ],
  },
];
