# Contrôles de contribution

Sur une pull request vers `master` ou un push sur cette branche, la CI vérifie les périodes de CV, le profil Documentalist (lorsqu’il existe), le typage et la compilation de production. Elle utilise le fichier de verrouillage Yarn sans modifier les versions. Aucun CV, paquet, artefact ni page web n'est publié.

Pour reproduire les contrôles avec Node.js 22 et Corepack, depuis la racine :

```sh
node --test tests/*.test.mjs
corepack yarn@1.22.22 install --frozen-lockfile --ignore-scripts --non-interactive
node_modules/.bin/tsc --noEmit --incremental false
npm run build
```

## Publication

Cette proposition retire l'ancienne étape automatique `semantic-release` **des deux événements**, y compris les pushes sur `master`. Elle ne modifie aucun jeton, tag ou paramètre du dépôt. Une CI verte ne constitue pas un accord de publication.

Avant de réactiver les publications, définir séparément la cible et le responsable de la validation. Le futur flux devra être déclenché manuellement depuis `master` pour une révision précise déjà vérifiée, dans un environnement protégé avec approbation et droits minimaux. Ne pas mettre de secret de publication dans les contrôles de contribution.
