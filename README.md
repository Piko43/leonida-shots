# Leonida Shots

Le jeu à boire à deux sur GTA 6 : défis tirés au sort, chronos et compteur de gorgées.
L'appli marche hors ligne une fois installée sur le téléphone, et garde la partie et les réglages dans le téléphone.

> Projet de fan non officiel, sans lien avec Rockstar Games ni Take-Two Interactive. Grand Theft Auto et GTA sont des marques de Take-Two Interactive. Aucun logo du jeu n'est utilisé.
>
> La carte de Leonida (`img/carte-leonida.jpg`) est la carte officielle publiée par Rockstar Games, intégrée telle quelle pour un usage de fan non commercial. Carte officielle © Rockstar Games.
>
> Jeu réservé aux adultes. L'abus d'alcool est dangereux pour la santé : à consommer avec modération.

## Mise en ligne sur GitHub Pages (gratuit)

1. Sur github.com, crée un nouveau dépôt **public** (par exemple `leonida-shots`).
2. Dans le dépôt, clique sur **Add file → Upload files**, puis glisse-dépose **tout le contenu** de ce dossier (y compris les dossiers `icons` et `img`). Valide avec **Commit changes**.
3. Va dans **Settings → Pages**. Dans « Build and deployment », choisis **Deploy from a branch**, branche **main**, dossier **/ (root)**, puis **Save**.
4. Attends une ou deux minutes : l'adresse apparaît en haut de la page Pages, du type `https://ton-pseudo.github.io/leonida-shots/`.

## Installation sur le téléphone

1. Ouvre l'adresse dans Chrome (ou Brave).
2. Menu **⋮ → Ajouter à l'écran d'accueil** (ou « Installer l'application »).
3. L'appli s'ouvre ensuite comme une appli normale, même sans connexion.

## Mettre à jour l'appli

1. Remplace les fichiers modifiés dans le dépôt (Upload files, même noms). Pour une nouvelle version, le plus simple est de redéposer tout le contenu du dossier.
2. Dans `sw.js`, le texte de la ligne `const CACHE = '...'` doit changer à chaque mise à jour (je m'en occupe dans les versions que je te fournis), pour que le téléphone récupère les nouveaux fichiers.
3. Sur le téléphone, ouvre l'appli deux fois (la première ouverture télécharge la mise à jour, la seconde l'affiche).

Les réglages modifiés dans l'appli sont gardés lors d'une mise à jour, sauf quand une version change la forme des roues : seules les directions sont alors reprises, le reste des roues repart des règles officielles. Pour repartir des valeurs des règles officielles : Réglages → « Revenir aux valeurs des règles officielles ».

## Contenu

| Fichier | Rôle |
| --- | --- |
| `index.html` | La page de l'appli |
| `style.css` | L'ambiance néon |
| `data.js` | Les valeurs par défaut : 53 défis, mises, roues, groupes d'animaux, gorgées |
| `carte.js` et `img/carte-leonida.jpg` | La carte officielle, son quadrillage et le masque de terre du point de départ |
| `app.js` | La logique : tirage, chronos, compteur, bilans, réglages |
| `sw.js` | Le mode hors ligne |
| `manifest.webmanifest` et `icons/` | L'installation sur l'écran d'accueil |
