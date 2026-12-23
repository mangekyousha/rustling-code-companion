#!/usr/bin/env bash
# Recompile la simulation Rust en WebAssembly et installe le résultat dans l'app.
# À relancer après chaque modification de rust/life/src.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$(mktemp -d)"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-/tmp/life-target}"
cd "$root/rust/life"
nix shell nixpkgs#rustc nixpkgs#cargo nixpkgs#wasm-pack nixpkgs#lld nixpkgs#gcc -c \
  sh -c "cargo test && wasm-pack build --target web --release --out-dir '$out'"
mkdir -p "$root/public/wasm" "$root/src/lib/wasm/life"
cp "$out/life_bg.wasm" "$root/public/wasm/life_bg.wasm"
cp "$out/life.d.ts" "$root/src/lib/wasm/life/life.d.ts"
# Le binaire est servi depuis /wasm/, pas depuis le dossier du code.
sed "s#new URL('life_bg.wasm', import.meta.url)#'/wasm/life_bg.wasm'#" "$out/life.js" \
  > "$root/src/lib/wasm/life/life.js"
grep -q "'/wasm/life_bg.wasm'" "$root/src/lib/wasm/life/life.js"
