/* tslint:disable */
/* eslint-disable */

export class Universe {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Nombre de cellules vivantes.
     */
    alive(): number;
    /**
     * Copie de la grille (âge de chaque cellule, ligne par ligne).
     */
    cells(): Uint8Array;
    clear(): void;
    generation(): number;
    height(): number;
    is_alive(row: number, col: number): boolean;
    constructor(width: number, height: number);
    /**
     * Pose un motif connu, centré sur (row, col). Renvoie false si le nom est inconnu.
     */
    place(name: string, row: number, col: number): boolean;
    /**
     * Remplit la grille au hasard. `density` est la part de cellules vivantes (0 à 1).
     */
    randomize(seed: number, density: number): void;
    set_cell(row: number, col: number, alive: boolean): void;
    /**
     * Avance d'une génération.
     */
    tick(): void;
    width(): number;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_universe_free: (a: number, b: number) => void;
    readonly universe_alive: (a: number) => number;
    readonly universe_cells: (a: number) => [number, number];
    readonly universe_clear: (a: number) => void;
    readonly universe_generation: (a: number) => number;
    readonly universe_height: (a: number) => number;
    readonly universe_is_alive: (a: number, b: number, c: number) => number;
    readonly universe_new: (a: number, b: number) => number;
    readonly universe_place: (a: number, b: number, c: number, d: number, e: number) => number;
    readonly universe_randomize: (a: number, b: number, c: number) => void;
    readonly universe_set_cell: (a: number, b: number, c: number, d: number) => void;
    readonly universe_tick: (a: number) => void;
    readonly universe_width: (a: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
