import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Pause, Play, Shuffle, StepForward } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import type { Universe } from "@/lib/wasm/life/life.js";

const COLS = 96;
const ROWS = 60;
const CELL = 10;

const TOOLS = [
  { id: "draw", label: "Dessiner" },
  { id: "glider", label: "Planeur" },
  { id: "lwss", label: "Vaisseau" },
  { id: "pulsar", label: "Pulsar" },
  { id: "r_pentomino", label: "R-pentomino" },
  { id: "gosper_gun", label: "Canon à planeurs" },
] as const;

type ToolId = (typeof TOOLS)[number]["id"];

export function LifeBoard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const universeRef = useRef<Universe | null>(null);
  const runningRef = useRef(false);
  const speedRef = useRef(12);
  const dirtyRef = useRef(true);
  const strokeRef = useRef<{ alive: boolean; row: number; col: number } | null>(null);

  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(12);
  const [tool, setTool] = useState<ToolId>("draw");
  const [generation, setGeneration] = useState(0);
  const [alive, setAlive] = useState(0);

  const syncStats = useCallback(() => {
    const u = universeRef.current;
    if (!u) return;
    setGeneration(u.generation());
    setAlive(u.alive());
    dirtyRef.current = true;
  }, []);

  // Charge la simulation Rust, puis lance la boucle d'affichage.
  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    let universe: Universe | null = null;

    const start = async () => {
      const life = await import("@/lib/wasm/life/life.js");
      await life.default();
      if (cancelled) return;

      universe = new life.Universe(COLS, ROWS);
      universe.place("gosper_gun", 10, 24);
      universe.place("pulsar", 40, 70);
      universeRef.current = universe;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = COLS * CELL * dpr;
      canvas.height = ROWS * CELL * dpr;
      ctx.scale(dpr, dpr);

      const css = getComputedStyle(document.documentElement);
      const color = (name: string) => css.getPropertyValue(name).trim();
      const board = color("--board");
      const shades = [color("--cell-new"), color("--cell"), color("--cell-old")] as const;

      const draw = (u: Universe) => {
        const cells = u.cells();
        ctx.fillStyle = board;
        ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
        shades.forEach((shade, bucket) => {
          ctx.fillStyle = shade;
          for (let i = 0; i < cells.length; i++) {
            const age = cells[i] ?? 0;
            if (age === 0) continue;
            const b = age === 1 ? 0 : age < 6 ? 1 : 2;
            if (b !== bucket) continue;
            ctx.fillRect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL - 1, CELL - 1);
          }
        });
      };

      let last = performance.now();
      const loop = (now: number) => {
        const u = universeRef.current;
        if (u) {
          if (runningRef.current && now - last >= 1000 / speedRef.current) {
            last = now;
            u.tick();
            setGeneration(u.generation());
            setAlive(u.alive());
            dirtyRef.current = true;
          }
          if (dirtyRef.current) {
            dirtyRef.current = false;
            draw(u);
          }
        }
        frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);

      setGeneration(universe.generation());
      setAlive(universe.alive());
      setReady(true);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        runningRef.current = true;
        setRunning(true);
      }
    };

    start().catch((error: unknown) => {
      console.error(error);
      if (!cancelled) setFailed(true);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      universeRef.current = null;
      universe?.free();
    };
  }, []);

  const toggleRunning = () => {
    runningRef.current = !runningRef.current;
    setRunning(runningRef.current);
  };

  const step = () => {
    universeRef.current?.tick();
    syncStats();
  };

  const randomize = () => {
    universeRef.current?.randomize((Math.random() * 0xffffffff) >>> 0 || 1, 0.28);
    syncStats();
  };

  const clear = () => {
    universeRef.current?.clear();
    runningRef.current = false;
    setRunning(false);
    syncStats();
  };

  const cellAt = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * COLS);
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * ROWS);
    return {
      row: Math.min(ROWS - 1, Math.max(0, row)),
      col: Math.min(COLS - 1, Math.max(0, col)),
    };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const u = universeRef.current;
    if (!u) return;
    const { row, col } = cellAt(event);
    if (tool === "draw") {
      const paint = !u.is_alive(row, col);
      u.set_cell(row, col, paint);
      strokeRef.current = { alive: paint, row, col };
      event.currentTarget.setPointerCapture(event.pointerId);
    } else {
      u.place(tool, row, col);
    }
    syncStats();
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const u = universeRef.current;
    const stroke = strokeRef.current;
    if (!u || !stroke) return;
    const { row, col } = cellAt(event);
    if (row === stroke.row && col === stroke.col) return;
    // Relie la case précédente à la nouvelle pour ne pas laisser de trous.
    const steps = Math.max(Math.abs(row - stroke.row), Math.abs(col - stroke.col));
    for (let s = 1; s <= steps; s++) {
      u.set_cell(
        Math.round(stroke.row + ((row - stroke.row) * s) / steps),
        Math.round(stroke.col + ((col - stroke.col) * s) / steps),
        stroke.alive,
      );
    }
    stroke.row = row;
    stroke.col = col;
    syncStats();
  };

  const endStroke = () => {
    strokeRef.current = null;
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={toggleRunning} disabled={!ready} className="min-w-28">
          {running ? <Pause /> : <Play />}
          {running ? "Pause" : "Lecture"}
        </Button>
        <Button variant="secondary" onClick={step} disabled={!ready || running}>
          <StepForward />
          Une étape
        </Button>
        <Button variant="secondary" onClick={randomize} disabled={!ready}>
          <Shuffle />
          Aléatoire
        </Button>
        <Button variant="secondary" onClick={clear} disabled={!ready}>
          <Eraser />
          Effacer
        </Button>

        <div className="flex min-w-56 flex-1 items-center gap-3 sm:ml-4">
          <label htmlFor="speed" className="text-sm text-muted-foreground">
            Vitesse
          </label>
          <Slider
            id="speed"
            aria-label="Vitesse"
            min={1}
            max={60}
            step={1}
            value={[speed]}
            onValueChange={(value) => {
              const next = value[0] ?? 12;
              speedRef.current = next;
              setSpeed(next);
            }}
            className="max-w-64"
          />
          <span className="w-20 font-mono text-xs tabular-nums text-muted-foreground">
            {speed} gén./s
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-lg border border-border bg-board shadow-[0_0_80px_-30px_var(--primary)]">
        <canvas
          ref={canvasRef}
          aria-label="Grille du jeu de la vie"
          className="block w-full cursor-crosshair touch-none"
          style={{ aspectRatio: `${COLS} / ${ROWS}` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
        />
        {!ready && (
          <p className="absolute inset-0 flex items-center justify-center font-mono text-sm text-muted-foreground">
            {failed ? "La simulation n'a pas pu démarrer." : "Chargement de la simulation…"}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Outil">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tool === t.id}
              onClick={() => setTool(t.id)}
              className={cn(
                "cursor-pointer rounded-md border px-3 py-1.5 text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring",
                tool === t.id
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <dl className="flex gap-6 font-mono text-sm">
          <div>
            <dt className="text-xs uppercase tracking-widest text-muted-foreground">Génération</dt>
            <dd data-testid="generation" className="text-xl tabular-nums text-foreground">
              {generation}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-muted-foreground">Vivantes</dt>
            <dd data-testid="alive" className="text-xl tabular-nums text-primary">
              {alive}
            </dd>
          </div>
        </dl>
      </div>

      <p className="text-sm text-muted-foreground">
        {tool === "draw"
          ? "Cliquez ou glissez sur la grille pour donner vie aux cellules ou les effacer."
          : "Cliquez sur la grille pour y poser le motif choisi."}{" "}
        Les bords se rejoignent : ce qui sort d'un côté revient de l'autre.
      </p>
    </section>
  );
}
