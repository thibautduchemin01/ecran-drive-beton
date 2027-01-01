# Écran Drive Béton

L'écran d'affichage de Drive Béton, et la régie pour le piloter.

| Page | Adresse |
|---|---|
| Régie (à ouvrir sur l'ordinateur) | `https://thibautduchemin01.github.io/ecran-drive-beton/regie.html` |
| Écran (à mettre en plein écran sur la télé) | `https://thibautduchemin01.github.io/ecran-drive-beton/` |

## Application Windows

Installateur : https://github.com/thibautduchemin01/ecran-drive-beton/releases/latest/download/Installer-Ecran-Drive-Beton.exe

L'application affiche le site ci-dessus dans ses propres fenêtres : toute modification faite ici y arrive toute seule, sans réinstaller.
Son code est dans `application/`. Si ce dossier change, augmenter `version` dans `application/package.json` : GitHub fabrique un nouvel installateur, à réinstaller par-dessus l'ancien.

## Mise en ligne

1. Sur GitHub, créer un dépôt **public** nommé `ecran-drive-beton`.
2. Cliquer sur « uploading an existing file », puis y glisser **tout le contenu** du dossier dézippé, y compris le dossier `.github`. Valider avec « Commit changes ».
3. Settings > Pages : « Deploy from a branch », branche `main`, dossier `/ (root)`, Save.
4. Onglet Actions > « Actualiser les actus » : une première mise à jour a dû partir toute seule. Sinon, « Run workflow ».
   Si cette ligne n'existe pas, le dossier `.github` n'a pas été envoyé : le glisser à nouveau.

Une à deux minutes plus tard, la régie est en ligne.

## Premier réglage, sur l'ordinateur de l'écran

1. Ouvrir la régie dans **Google Chrome** ou **Microsoft Edge**.
2. Photos > « Choisir le dossier », puis accepter. Quand le navigateur le propose, prendre « Autoriser à chaque visite ».
3. « Ouvrir l'écran », puis double-cliquer dedans pour le plein écran.

Les réglages, les messages et les photos restent dans ce navigateur, sur cet ordinateur. Ils ne sont pas sur GitHub.

## Modifier le contenu

Tout se fait sur GitHub : ouvrir le fichier, cliquer sur le crayon, modifier, « Commit changes ».
L'écran prend les nouveautés chaque nuit vers 4 h, ou tout de suite avec « Recharger l'écran » dans la régie.

| Pour changer | Fichier |
|---|---|
| Les blagues et anecdotes | `contenu/anecdotes.txt` |
| Les infos Drive Béton (horaires, produits) | `contenu/infos-maison.txt` |
| Les consignes de sécurité | `contenu/securite.txt` |
| Les sources d'actualités | `contenu/sources-actus.txt` |
| Le logo | déposer un fichier `logo.png` à la racine |

Le mode d'emploi est écrit en haut de chaque fichier.

## Comment ça marche

- `index.html` : l'écran. `regie.html` : la régie. `commun.js` : ce qu'elles partagent (saints, jours fériés, météo, photos).
- **Actualités** : un navigateur n'a pas le droit de lire la plupart des flux RSS. C'est donc GitHub qui les lit toutes les heures entre 5 h et 21 h environ (`outils/actualiser.mjs`) et range le résultat dans la branche `donnees`. Ne pas supprimer cette branche.
- **Météo** : prévisions de l'Institut météorologique de Norvège (MET Norway, CC BY 4.0), relues toutes les 30 minutes.
- **Coulage** : repères simples. Précautions sous 5 °C, au-dessus de 30 °C, dès 0,2 mm de pluie par heure ou 40 km/h de vent. À éviter sous 0 °C, au-dessus de 35 °C, dès 1 mm par heure ou au-dessus de 60 km/h. Les seuils sont dans `commun.js`, fonction `avisCoulage`. Ils ne remplacent pas les règles du chantier.
- **Photos** : tirage au sort chaque jour, sans répétition tant que tout le dossier n'est pas passé. Dix photos d'avance sont gardées en cas de dossier inaccessible.
- **Sécurité** : le compteur s'affiche dès que la date du dernier accident est réglée dans la régie. La consigne change le lundi.
- **Anniversaires** : saisis dans la régie, rangés dans le navigateur. Ne jamais écrire les noms de l'équipe dans ce dépôt, il est public.
- **Sans internet** : l'écran continue avec les dernières données connues.
