# Beaulieu Gestion Locative, site démo

Site vitrine de démonstration pour Beaulieu Gestion Locative : gestion locative de multiplexes à Laval, Montréal-Nord et sur la Rive-Nord.

Prototype généré avec v0 (Next.js 16, Tailwind 4, Base UI), importé depuis `ronduce26-svg/beaulieu-demo-test` (commit `d7bb799`). Ce dossier est désormais la version suivie : les modifications faites dans v0 n'arrivent pas ici.

## Pages

- `/` : accueil (services, méthode, tarifs, FAQ, formulaire d'audit)
- `/contact` : contact

Le contenu (chiffres, tarifs, FAQ) est dans `lib/site-content.ts`. Les chiffres affichés sont des valeurs de démonstration. Le formulaire d'audit n'envoie rien.

## Lancer en local

Utiliser pnpm 9, la version du lockfile :

```bash
cd beaulieu-demo
npx pnpm@9 install
npx pnpm@9 dev
```

Puis ouvrir http://localhost:3000.

## État connu

`next.config.mjs` ignore les erreurs TypeScript au build (`ignoreBuildErrors: true`). `npx tsc --noEmit` en signale deux, dans `components/site-app.tsx`.
