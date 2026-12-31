#!/usr/bin/env bash
# Run from the repository root with Blender, Rust, Node, Python and Embree 4 installed.
set -euo pipefail
mkdir -p work Museum/Assets/StreamingAssets/Hall models
python3 tools/materials.py
blender -b -t 2 -P tools/sculpt.py
cp work/StandardBearer.blend models/StandardBearer.blend
node tools/labels.mjs
node tools/station.mjs
"${CXX:-g++}" -std=c++20 -O3 -ffast-math -fopenmp tools/bake.cpp -lembree4 -o work/bake
rustc --edition=2021 -O tools/pack.rs -o work/pack
OMP_NUM_THREADS="${OMP_NUM_THREADS:-2}" work/bake "${1:-24}"
work/pack
node tools/finish.mjs
npm run build
npm test
