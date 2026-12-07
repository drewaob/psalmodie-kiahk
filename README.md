# Psalmodie Kiahk – diffusion synchronisée (projecteur + live sous-titres)

Une seule application, hors ligne, qui remplace vos deux PowerPoint :

* **Projecteur** : le texte noir de la V4.3 (copte / arabe / français), mise en page d'origine.
* **Live** : le bandeau blanc à 3 colonnes de la V2 sur **fond vert** (`#008C01`, modifiable) à incruster dans OBS / vMix.
* **Un seul clic / une seule touche** fait avancer les deux fenêtres ensemble (3 151 étapes).

## Utilisation
1. Lancer `Psalmodie Kiahk.exe` (Windows) ou l'application du `.dmg` (Mac). Rien à installer pour la version portable.
2. Dans la console, choisir l'écran du projecteur → **Ouvrir la projection** (plein écran).
3. **Ouvrir le live (vert)** → dans OBS : *Capture de fenêtre* sur « Psalmodie – LIVE sous-titres », filtre *Chroma Key* (vert), ou plein écran sur un 2ᵉ écran/NDI.
4. Piloter : `→` `Espace` `Entrée` `PgSuiv` = suivant · `←` `PgPréc` = précédent · `Début`/`Fin` · `B` = noir projecteur · `L` = masquer sous-titres · `F` = plein écran.
   Les touches marchent dans la console, la projection et le live. Clic sur la projection = suivant, clic droit = précédent, clic sur « Menu » ou un lien = saut direct.
5. Colonne de gauche : sections (Ten ;ynou, Hos, doxologies, théotokies…) et **recherche** (copte, arabe, français).
La position est mémorisée à la fermeture.

## Version navigateur (secours)
Ouvrir `web/index.html` dans Chrome/Edge, cliquer sur *Ouvrir la projection* et *Ouvrir le live*, glisser la fenêtre projection sur le projecteur, touche `F`.

## Polices
Incluses dans l'appli : CS Avva Shenouda, Avva_Marcos, Coptic1. Book Antiqua / Calibri / Arial viennent de Windows/Office.

## Compiler soi-même
```
npm install
npm run build:win      # .exe  (Windows ou Linux)
npm run build:mac      # .dmg  (macOS uniquement) – ou via GitHub Actions (.github/workflows/build.yml)
```
