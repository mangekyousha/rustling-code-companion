# Rustling Code Companion

Une implémentation interactive du **Jeu de la vie de Conway**, avec un moteur simulé en **Rust** compilé en **WebAssembly** et une interface web en **React / TanStack Start**.

**Démo** : https://rustling-code-companion.lovable.app

## Fonctionnalités

- Simulation du Jeu de la vie sur une grille torique (les bords se rejoignent).
- Moteur Rust (`rust/life`) exposé au navigateur via `wasm-bindgen`.
- Contrôles interactifs : lecture/pause, pas à pas, vitesse, aléatoire, effacement.
- Dessin direct sur la grille et placement de motifs (planeur, vaisseau, pulsar, R-pentomino, canon à planeurs).
- Visualisation de l'âge des cellules et statistiques (génération, cellules vivantes).

## Prérequis

- [Node.js](https://nodejs.org/) et npm
- Pour recompiler le WebAssembly : [Nix](https://nixos.org/download/) (le script utilise `nix shell` pour fournir `rustc`, `cargo`, `wasm-pack`, etc.)

## Démarrage

```sh
git clone https://github.com/mangekyousha/rustling-code-companion
cd rustling-code-companion
npm i
npm run dev
npm i
npm run dev
```

L'application est ensuite disponible sur le serveur de développement Vite.

## Scripts

```sh
npm run dev        # lance le serveur de développement
npm run build      # build de production
npm run preview    # prévisualise le build
npm run lint       # vérifie le lint
npm run test       # lance les tests frontend (Vitest)
```

## WebAssembly (Rust)

Le code de simulation se trouve dans `rust/life/`. Le binaire WASM généré est versionné dans :

- `public/wasm/life_bg.wasm` (binaire servi par l'app)
- `src/lib/wasm/life/` (bindings JS/TS générés)

Après une modification du code Rust, recompilez avec :

```sh
bash scripts/build-wasm.sh
```

Ce script lance les tests Rust (`cargo test`), compile le crate en WASM avec `wasm-pack`, puis copie les artefacts aux emplacements attendus par l'application.

Pour lancer uniquement les tests Rust :

```sh
cd rust/life && cargo test
```

## Structure du projet

```text
.
├── public/wasm/          # Binaire WebAssembly servi au navigateur
├── rust/life/            # Crate Rust (logique du Jeu de la vie)
├── scripts/build-wasm.sh # Build WASM + copie des artefacts
└── src/
    ├── components/       # UI (plateau de jeu)
    ├── lib/wasm/life/    # Bindings JS/TS générés par wasm-pack
    └── routes/           # Routes TanStack Start
```

## Développement avec Lovable

Ce projet peut aussi être édité via [Lovable](https://lovable.dev/projects/c7ce6536-9e71-46b9-a1e6-844225d457e4). Les changements poussés sur le dépôt et les changements faits dans Lovable restent synchronisés.
