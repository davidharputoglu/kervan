# Kervan — Simulateur de Transport & Logistique

Application web complète de simulation de transport et de logistique inspirée d’OpenTTD, 100 % en français par défaut.

**Stack :** React 18 + TypeScript + Vite + Tailwind CSS + Three.js (3D WebGL) + rendu isométrique 2.5D en Canvas + Web Audio API.

**Auteur :** David HARPUTOGLU, avec l’aide d’outils d’intelligence artificielle (IA).
Contact : kasparof57@gmail.com · GitHub : [davidharputoglu/kervan](https://github.com/davidharputoglu/kervan) · **Version 0.1.0**.

## Lancer le projet

```bash
npm install
npm run dev      # serveur de développement (port 3000)
npm run build    # vérification TypeScript + build de production
npm run preview  # prévisualiser le build
```

## Applications de bureau (Windows / Linux)

Le jeu existe aussi comme application de bureau Electron (mêmes fonctionnalités que la version web, données enregistrées localement dans le dossier utilisateur de l'application). Les paquets prêts à l'emploi sont dans `release/` :

| Système | Fichier | Installation |
|---|---|---|
| Linux — Debian, Ubuntu, Mint… | `kervan_0.1.0_amd64.deb` | `sudo apt install ./kervan_0.1.0_amd64.deb` |
| Linux — Fedora, RHEL, openSUSE, Mageia… | `kervan-0.1.0-x86_64.rpm` | `sudo dnf install ./kervan-0.1.0-x86_64.rpm` (ou `sudo zypper install ./kervan-0.1.0-x86_64.rpm`) |
| Linux — toutes distributions | `Kervan-0.1.0-x64.AppImage` | `chmod +x Kervan-0.1.0-x64.AppImage` puis double-clic |
| Linux — installateur script | `Kervan-0.1.0-linux-x64.sh` | `bash Kervan-0.1.0-linux-x64.sh` (installe dans `~/.local/share/kervan`, sans droits administrateur ; `--uninstall` pour désinstaller) |
| Linux — archive portable | `Kervan-0.1.0-linux-x64.tar.gz` | extraire l'archive puis lancer `./kervan` |
| Windows — installateur | `Kervan-Setup-0.1.0.exe` | double-clic puis suivre l'assistant d'installation |
| Windows — version portable | `Kervan-Portable-0.1.0.exe` | double-clic, aucune installation |
| Windows — archive portable | `Kervan-0.1.0-win-x64.zip` | décompresser puis lancer `Kervan.exe` |
| Code source | `Kervan-0.1.0-source.tar.gz` / `.zip` | `npm install` puis `npm run dev` ou `npm run desktop` |

Dans l'application de bureau : F11 bascule le plein écran, F12 ouvre les outils de développement. La sauvegarde automatique et les parties sont dans le stockage local de l'application (dossier `Kervan` de `~/.config` sous Linux, `%APPDATA%` sous Windows).

### Construire les paquets

```bash
npm install                    # installe aussi Electron et electron-builder
npm run desktop                # lance l'application de bureau depuis les sources
npm run dist:linux             # AppImage, .deb, .rpm et .tar.gz dans release/
npm run dist:sh                # installateur autonome .sh (à partir du .tar.gz)
npm run dist:source            # archives du code source dans release/
npm run dist:win               # sur Windows : installateur NSIS, portable et zip
npm run dist:win:zip           # sur Linux : archive Windows portable .zip uniquement
```

L'installateur Windows `Kervan-Setup-0.1.0.exe` (NSIS) et la version `Kervan-Portable-0.1.0.exe` se construisent sous Windows avec `npm run dist:win` (ou sous Linux avec Wine installé). Le paquet `.rpm` demande `rpmbuild` (`rpm` ou `rpm-build` selon la distribution).

### Installateurs sur GitHub

Les fichiers d'installation sont publiés dans la section **Releases** du dépôt : https://github.com/davidharputoglu/kervan/releases

Le workflow GitHub Actions [`.github/workflows/build-installers.yml`](.github/workflows/build-installers.yml) construit le jeu sous Linux et sous Windows à chaque envoi sur `main` (ou sur un tag `v*`, ou manuellement), puis ajoute tous les fichiers d'installation à la Release de la version en cours (`v0.1.0`).

## Fonctionnalités

- **Design & thèmes** : Turquoise Océanique par défaut, thèmes Turquoise, Dark, Black OLED, Rétro OpenTTD 1994, créateur de thèmes personnalisés avec aperçu en direct, export/import JSON et sauvegarde locale.
- **Accueil** : lancement rapide, nouvelle partie, scénarios (Intercités 1981, Bassin Sidérurgique 1950, Archipel Insulaire 2000), chargement, éditeur de carte, tutoriel en 6 étapes, paramètres, mentions légales (licence MIT en français, hommage OpenTTD, marques, vie privée).
- **Cartes** : tailles 64 à 512, génération déterministe par graine, 4 climats, 4 formes terrestres, 5 reliefs, rivières, ratio d’eau, densités de villes et d’industries. Éditeur : terrassement, eau, arbres, villes, industries.
- **Entreprise** : nom et PDG générés, 16 couleurs OpenTTD, siège social (HQ), cote de performance sur 1000 points avec grades, portrait PDG vectoriel SVG (12 attributs : peau, visage, coiffure, cheveux, yeux, iris, nez, expression, pilosité, lunettes/monocle, costume, cravate).
- **Simulation** : 11 modes de transport (train, bus, camion, taxi, vélo, avion, navire, aéroglisseur, tramway, dirigeable, monorail), évolution historique 1950–2050+, 14 cargaisons, 11 industries avec chaînes de production, croissance des villes, économie (revenus à la distance, entretien, emprunts à intérêt, bilan mensuel), pannes selon la difficulté.
- **Construction** : voies ferrées, routes, pistes cyclables, tramways, monorails, canaux (clic-glisser), 10 types de gares, dépôts, HQ, bulldozer, nivellement, inspection des tuiles.
- **Rendu & HUD** : vue 3D WebGL Three.js ou isométrique 2.5D, minimap interactive, barre supérieure (trésorerie, date, vitesse pause/×1/×2/×4, menus), barre d’outils, répertoires (villes, industries, gares, aide), barre d’état.
- **Paramètres** (4 onglets : Affichage & jeu, Apparence, Audio, Données & réglages) :
  - **Affichage & jeu** : 27 langues — français, anglais, espagnol, italien, portugais, arabe, allemand et 20 langues turciques (turc, azéri, turkmène, ouzbek, kazakh, kirghiz, tatar, bachkir, ouïghour, sakha, tchouvache, tatar de Crimée, gagaouze, karakalpak, koumyk, karatchaï-balkar, nogaï, touva, khakasse, altaï) ; arabe et ouïghour en RTL —, 7 devises, difficulté, moteur graphique (3D, isométrique, classique), qualité graphique (basse, moyenne, haute), taille de l’interface (85 à 130 %), grille, courbes de niveau, réduction des animations, bouton plein écran, sauvegarde automatique en quittant, pause quand la fenêtre perd le focus, bloc « À propos » (version, auteur, licence, GitHub).
  - **Apparence** : thèmes et créateur de thèmes personnalisés (aperçu en direct, export/import JSON).
  - **Audio** : volume, coupure du son, test des effets (synthèse Web Audio).
  - **Données & réglages** : export/import des paramètres en JSON, réinitialisation des paramètres, effacement des sauvegardes locales avec confirmation.

## Avertissement (disclaimer)

Kervan est un jeu vidéo de divertissement et d’apprentissage, fourni **« en l’état »**, sans garantie expresse ou implicite de fonctionnement, de disponibilité ou d’adéquation à un usage particulier. Les données économiques, horaires, vitesses, prix et capacités sont simplifiés et ne reflètent pas la réalité. L’auteur ne peut être tenu responsable d’une perte de sauvegarde, d’une perte de données ou d’un dommage indirect lié à l’utilisation du logiciel.

Des parties du code, des textes, des traductions et des données ont été rédigées avec l’aide d’outils d’intelligence artificielle (IA). Des erreurs ou des traductions imparfaites peuvent subsister ; elles n’ont pas de valeur contractuelle. Signalez-les à kasparof57@gmail.com.

Kervan est un hommage non officiel à Transport Tycoon (Chris Sawyer, 1994) et à OpenTTD. Kervan n’est affilié ni à Chris Sawyer, ni à l’équipe OpenTTD, ni à aucun constructeur ou transporteur cité. Les noms de véhicules et de marques sont utilisés de façon descriptive ; toutes les marques citées appartiennent à leurs propriétaires respectifs. Les graphismes, sons et cartes d’OpenTTD ne sont pas réutilisés.

La page « Mentions légales » de l’application contient le texte complet : licence MIT, auteur et crédits, avertissement et marques, vie privée et stockage local. Elle est rédigée en français ; le texte français fait foi.

## Confidentialité et données

Kervan ne demande aucun compte et ne collecte aucune donnée personnelle : aucune donnée n’est envoyée à un serveur, le jeu fonctionne hors ligne, sans traceur, sans publicité et sans analyse d’audience. Les sauvegardes, thèmes personnalisés et paramètres sont stockés uniquement en local : `localStorage` dans le navigateur, dossier utilisateur de l’application en version bureau (`~/.config/Kervan` sous Linux, `%APPDATA%\Kervan` sous Windows). Les sauvegardes et réglages s’effacent depuis le jeu (écran de chargement, onglet « Données & réglages »).

## Licence

Code publié sous licence MIT — voir le fichier [LICENSE](LICENSE). Copyright (c) 2026 David HARPUTOGLU.

## Auteur et crédits

Kervan est conçu et développé par **David HARPUTOGLU**, avec l’aide d’outils d’intelligence artificielle (IA) : code, textes, traductions et une partie des données de jeu préparés avec cette assistance, sous la direction et la responsabilité de l’auteur.

- E-mail : kasparof57@gmail.com
- GitHub : https://github.com/davidharputoglu/kervan
- Version actuelle : 0.1.0 — Licence MIT
- Hommage : Transport Tycoon (Chris Sawyer, 1994) et OpenTTD (projet libre, non affilié)
- Technologies : React, TypeScript, Vite, Tailwind CSS, Three.js, Electron, Web Audio API, SVG vectoriel
