import { createFileRoute } from "@tanstack/react-router";

import { LifeBoard } from "@/components/LifeBoard";

const title = "Jeu de la vie — Rust et WebAssembly";
const description =
  "Dessinez des cellules, posez des planeurs et regardez-les évoluer : le jeu de la vie de Conway, simulé en Rust dans votre navigateur.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="min-h-screen bg-background font-sans text-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-12">
        <header className="flex flex-col gap-3">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-primary">
            Rust · WebAssembly
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">Jeu de la vie</h1>
          <p className="max-w-2xl text-muted-foreground">
            Une cellule naît avec exactement trois voisines, survit avec deux ou trois, et meurt
            sinon. Dessinez sur la grille, posez un motif, puis laissez tourner.
          </p>
        </header>
        <LifeBoard />
      </div>
    </main>
  );
}
