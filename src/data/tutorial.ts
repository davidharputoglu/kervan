export interface TutorialStep {
  title: string;
  icon: string;
  body: string;
  tips: string[];
  keys: string[];
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: '1. Fondations & tracé des voies',
    icon: '🛤️',
    body: 'Choisissez un réseau dans la barre de construction (voie ferrée, route, piste cyclable, tramway, monorail, canal). Cliquez puis faites glisser sur la carte pour tracer. Utilisez Élever / Abaisser pour aplanir un terrain difficile.',
    tips: [
      'Une ligne droite coûte moins cher qu’un zigzag : planifiez la pente avant de tracer.',
      'Le canal transforme une terre en voie d’eau pour les navires et aéroglisseurs.',
      'Le bulldozer retire voies, gares et arbres : attention aux remboursements partiels.',
    ],
    keys: ['R', 'Clic gauche = tracer', 'Molette = zoom', 'Clic droit = pivoter (3D)'],
  },
  {
    title: '2. Gares, arrêts & dépôts',
    icon: '🚉',
    body: 'Posez des gares et arrêts près des villes et des industries. Chaque type de gare a son propre rayon de desserte : plus il est grand, plus la gare collecte de marchandises. Les dépôts servent de point d’attache à votre flotte.',
    tips: [
      'Une gare ferroviaire couvre 5 tuiles autour d’elle. L’aéroport couvre 8 tuiles.',
      'Les ports se posent sur l’eau ; les autres gares se posent sur la terre ferme.',
      'Chaque gare doit être reliée au réseau de son mode de transport.',
    ],
    keys: ['Survolez une tuile pour voir son coût', 'Inspecter pour voir la production locale'],
  },
  {
    title: '3. Achat de véhicules & ordres de ligne',
    icon: '🚌',
    body: 'Ouvrez Véhicules > Acheter. Choisissez un modèle débloqué selon l’année (les véhicules apparaissent avec leur année d’introduction réelle). Ajoutez au moins deux gares à ses ordres : le véhicule fera la navette et chargera les marchandises disponibles.',
    tips: [
      'Un véhicule voyageurs transporte des passagers ; un véhicule fret transporte toute cargaison industrielle.',
      'Si l’itinéraire est non connecté, un avertissement s’affiche : reliez les gares par le bon réseau.',
      'Un véhicule avion ou dirigeable vole en ligne directe : aucune voie n’est nécessaire.',
    ],
    keys: ['Véhicules > Acheter', 'Ordres : cochez les gares dans l’ordre'],
  },
  {
    title: '4. Chaînes industrielles & cargaisons',
    icon: '🏭',
    body: 'Les industries transforment les matières premières : Charbon + Minerai de fer → Aciérie → Acier → Usine → Marchandises → Villes. Forêt → Scierie → Fabrique de meubles. Ferme → Agroalimentaire → Nourriture. Puits de pétrole → Raffinerie → Carburant.',
    tips: [
      'Chaque unité livrée rapporte selon la distance parcourue et le type de cargaison.',
      'Les villes acceptent marchandises, nourriture, meubles, courrier et passagers.',
      'Une ville bien desservie grandit : plus de passagers, plus de revenus.',
    ],
    keys: ['Industries : icônes et stocks', 'Cargo : visibles sur les gares'],
  },
  {
    title: '5. Finances, emprunts & rentabilité',
    icon: '💰',
    body: 'La trésorerie finance constructions et achats. Les véhicules coûtent chaque jour. En cas de manque, empruntez dans Entreprise > Finances (avec intérêts) ou réduisez les coûts. Le bilan mensuel détaille revenus et dépenses.',
    tips: [
      'Facile : construction −20 %, aucune panne. Difficile : +25 % et pannes fréquentes.',
      'Remboursez tôt : les intérêts courent chaque mois.',
      'La cote de performance sur 1000 points récompense flotte, gares, bénéfice, emprunt et actifs.',
    ],
    keys: ['Entreprise > Finances', 'Score : barre de progression'],
  },
  {
    title: '6. Modes de vue',
    icon: '🌍',
    body: 'Basculez entre la vue 3D WebGL (Three.js), la vue isométrique 2.5D et la compatibilité classique dans Paramètres > Moteur graphique. La minimap interactive permet de recentrer la caméra d’un clic. La grille et les courbes de niveau se règlent aussi dans les Paramètres.',
    tips: [
      'En 3D : clic gauche pour pivoter, clic droit pour déplacer, molette pour zoomer.',
      'Choisissez 2.5D sur un ordinateur modeste pour une meilleure fluidité.',
      'Le thème Rétro 1994 recrée les fenêtres biseautées de l’époque.',
    ],
    keys: ['Minimap : cliquer pour recentrer', 'Paramètres > Graphismes'],
  },
];
