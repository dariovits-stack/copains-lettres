# Instructions pour l'agent : appli Android « Les copains des lettres »

## But
Une appli Android hors ligne pour apprendre à lire à une enfant de 6 ans, utilisée avec un parent à côté. Elle reprend l'appli web actuelle (`lettres-v2.html`, fichier modèle) et ajoute : les sons à 2 et 3 lettres, des mondes, des niveaux, des étoiles.

## Règles absolues
1. **Une étape à la fois.** À la fin d'une étape, tu t'arrêtes, tu fais un compte rendu de 10 lignes max (fait / test lancés / problèmes) et tu attends le feu vert.
2. **Une étape est finie quand ses tests passent**, pas quand tu penses que c'est bon. Lance les tests et colle le résultat dans le compte rendu.
3. **Tu n'inventes rien de pédagogique** : lettres, mots, découpages, histoires, seuils d'étoiles viennent uniquement de `contenu.json`. Si une règle manque ou se contredit, tu t'arrêtes et tu poses la question.
4. **Pas de pub, pas de suivi, pas de compte, aucune requête internet.** Retire la permission INTERNET du manifest. Polices intégrées (`@fontsource/andika`, `@fontsource/baloo-2`).
5. **Public : enfant de 6 ans au doigt.** Boutons d'au moins 56 px, pas de double appui, pas de clic long sauf pour l'espace parent, texte en minuscules d'imprimerie, police Andika pour les lettres et les mots.
6. `contenu.json` ne se modifie jamais. `python3 -I scripts/verifier_contenu.py` doit toujours afficher `erreurs: 0`.

## Choix techniques
- React + TypeScript + Vite, tests avec Vitest.
- Capacitor pour Android (`@capacitor/core`, `@capacitor/android`, plugins `@capacitor/app`, `@capacitor/filesystem`, `@capacitor/share`, `@capacitor-community/keep-awake`).
- Données : IndexedDB (via `idb-keyval`), pas localStorage : les dessins prennent de la place.
- Le moteur (règles) est du TypeScript pur dans `src/moteur/`, sans React, sans accès au navigateur. Les écrans l'appellent.
- Dépôt : `src/moteur/`, `src/ecrans/`, `src/donnees/contenu.json` (copie), `scripts/`, `android/`, `.github/workflows/`.

## Le fichier `contenu.json`
- `graphemes` : chaque son (1, 2 ou 3 lettres) avec `ecrit`, `nom` du personnage, `son`, `histoire`, `geste`, `emoji` (provisoire : l'appli dessine les personnages à partir de la lettre, comme dans le modèle), `type`, et `syllabes` quand une liste est imposée.
- `mondes` : l'ordre des graphèmes en 4 mondes. L'ordre dans le monde = l'ordre des niveaux.
- `mots` : `[mot, décomposition]`. Notation : `.` sépare les graphèmes, `-` les syllabes, `(x)` une lettre muette. `s_z`, `c_s`, `g_j` sont des graphèmes qui s'écrivent avec une seule lettre (s, c, g) mais sonnent autrement.
- `regles` : toutes les règles du moteur, en français. Ce sont les spécifications.
- `tests` : cas concrets que le moteur doit réussir.
- `paires_pieges` : paires de mots à faire distinguer.

## Les étapes

### 1. Squelette
Projet Vite + React + TS, Capacitor initialisé, polices intégrées, écrans vides reliés (accueil, séance, révision, syllabes et mots, album, dessin, suivi parent), Vitest installé avec un test qui passe.
**Fini quand** : `npm run build` et `npm test` passent, l'appli s'ouvre dans un navigateur et on circule entre les écrans.

### 2. Moteur (`src/moteur/`) , sans écran
- `decomposer(mot)` : lit la notation, renvoie graphèmes, syllabes, lettres muettes ; vérifie que les lettres recollent au mot.
- `motLisible(mot, appris, duJour)` selon `regles.mot_lisible`.
- `syllabesDe(graphème, appris)` selon `regles.syllabes_*`.
- Étoiles 1, 2, 3, étoile ternie, ouverture des niveaux et des mondes, lettre du jour, révision pondérée : tout selon `regles`.
- Une fonction pure par règle, un état sérialisable (JSON) en entrée et en sortie.
- Tests : tous les cas de `tests`, plus au moins un test par règle de `regles`.
**Fini quand** : tous ces tests passent. Colle leur liste dans le compte rendu.

### 3. Écrans actuels
Reproduire fidèlement `lettres-v2.html` (mise en page, couleurs, boutons, séance du jour en 3 étapes, dessin au doigt, album, suivi parent), en utilisant le moteur. Les personnages sont dessinés à partir de la lettre comme dans le modèle ; pour les nouveaux graphèmes, une version simple (lettres reliées par un arc + l'emoji de `contenu.json` en petit) suffit pour l'instant.
**Fini quand** : une séance du jour complète va jusqu'au bout au format tablette (captures d'écran à 1280×800 et 800×1280 dans le compte rendu).

### 4. Sons à 2 et 3 lettres
- Le graphème s'affiche comme un bloc : les lettres sont reliées par un arc dessous et ne se séparent jamais, y compris à la fin d'une ligne.
- Dans les mots : graphème du jour en couleur (règle `couleur_qui_s_efface`), lettres muettes en gris très clair, syllabes séparées par de petits espaces.
- Animation de la bulle à la présentation d'un nouveau son : les lettres glissent l'une vers l'autre puis s'entourent (200 à 400 ms, désactivée si `prefers-reduced-motion`).
- « Chasse au son » : un mot s'affiche, elle touche les lettres qui forment le son demandé.
- « Paires pièges » : les paires de `paires_pieges`, elle touche le mot que le parent lit à voix haute.
**Fini quand** : tous les mots de `contenu.json` s'affichent sans erreur (test automatique) et les cas de `tests` qui concernent l'affichage passent.

### 5. Mondes, niveaux, étoiles
Carte des 4 mondes, niveaux avec cadenas et étoiles (⭐ ternie en gris), ouverture selon `regles`. L'espace parent (suivi, validation d'une lettre) s'ouvre par un appui long de 2 secondes, pour que l'enfant ne valide pas seule.
**Fini quand** : un test de parcours simulé (appris + étoiles) ouvre les bons niveaux et les bons mondes aux bons seuils.

### 6. Sauvegarde
Exporter un fichier JSON (dessins compris) via Filesystem + Share, importer un fichier, et **importer la sauvegarde de la v2** : clé `copains-lettres-v2`, structure `{stats, connues, courante, depuis, dessins, jours}`. Les `connues` deviennent « appris » avec 3 étoiles (`regles.acquis_importes`), `stats` et `dessins` sont conservés.
**Fini quand** : un test importe un exemple de sauvegarde v2 (fourni par le parent) et retrouve les mêmes lettres, scores et dessins.

### 7. Android
- Icône, nom « Copains des lettres », plein écran, écran maintenu allumé pendant une séance, bouton retour d'Android = écran précédent (jamais de sortie directe depuis une séance).
- GitHub Actions : à chaque tag `v*`, build + APK signé en release, publié dans la Release GitHub.
- **Signature** : la clé est créée une seule fois par le parent avec `keytool`. Elle est stockée dans les secrets GitHub (`KEYSTORE_B64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`), jamais dans le dépôt. `versionCode` = numéro d'exécution du workflow. Une mise à jour ne s'installe par-dessus que si la signature est identique : ne jamais la changer.
**Fini quand** : l'APK s'installe sur la tablette, fonctionne en mode avion, et l'installation d'une version suivante garde les données.

### 8. Essais avec le parent
Liste de vérification à faire sur la tablette : installation, séance complète, dessin, validation d'une lettre, sauvegarde, mise à jour.

## Quand t'arrêter et demander
- Une règle de `regles` est ambiguë ou semble produire un résultat absurde.
- Un mot de `contenu.json` te paraît mal découpé.
- Un test échoue et tu hésites entre corriger le test et corriger le code (ne modifie jamais un test pour le faire passer sans demander).
