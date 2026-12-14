# Contrôles de contribution

Sur une pull request vers `master` ou un push sur cette branche, la CI vérifie les périodes de CV, le profil Documentalist (lorsqu’il existe), la lecture locale iCalendar, le typage et la compilation de production. Elle utilise le fichier de verrouillage Yarn sans modifier les versions. Aucun CV, paquet, artefact ni page web n'est publié.

Pour reproduire les contrôles avec Node.js 22 et Corepack, depuis la racine :

```sh
corepack yarn@1.22.22 install --frozen-lockfile --ignore-scripts --non-interactive
node --test tests/*.test.mjs
node_modules/.bin/tsc --noEmit --incremental false
npm run build
```

## Calendrier local

Avec le build de production lancé sur `127.0.0.1:3000`, le test facultatif
`node tests/calendar-browser.cjs` utilise Playwright et Chromium déjà installés
dans l’environnement de test. Il ouvre `/calendar`, importe un calendrier fictif
et simule le suivi d’un fichier local. Il ne valide ni une connexion à un
fournisseur externe, ni la boîte de dialogue native de sélection du fichier.

L’import (.ics, 2 Mo maximum) ne stocke ni ne transmet le calendrier. Quand le
navigateur le permet, le suivi relit le fichier choisi une fois par minute tant
que l’onglet est visible, ainsi qu’au retour sur l’onglet. Arrêter et effacer
ou recharger la page met fin au suivi. Si le navigateur conserve une permission
de lecture, elle se gère séparément dans ses paramètres.

## Publication

Cette proposition retire l'ancienne étape automatique `semantic-release` **des deux événements**, y compris les pushes sur `master`. Elle ne modifie aucun jeton, tag ou paramètre du dépôt. Une CI verte ne constitue pas un accord de publication.

Avant de réactiver les publications, définir séparément la cible et le responsable de la validation. Le futur flux devra être déclenché manuellement depuis `master` pour une révision précise déjà vérifiée, dans un environnement protégé avec approbation et droits minimaux. Ne pas mettre de secret de publication dans les contrôles de contribution.
