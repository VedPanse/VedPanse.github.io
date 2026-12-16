#!/bin/sh
set -eu
cd "$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
cargo build --locked --release --target wasm32-unknown-unknown --lib -p ved-site
wasm-bindgen --target web --out-dir wasm --out-name ved_site --no-typescript target/wasm32-unknown-unknown/release/ved_site.wasm
cargo run --locked --release -p ved-site --bin site -- build
