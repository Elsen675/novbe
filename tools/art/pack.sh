#!/bin/sh
# Xam GLB → sıxılmış (quantize + meshopt). Dekoder oyunun içindədir.
W=${ART_WORK:-/tmp/novbe-art}
for n in props shell; do npx gltf-transform meshopt "$W/${n}_raw.glb" "public/models/$n.glb" --level medium --quantize-position 16 --quantize-color 16 2>&1 | grep -iE "error"; done
for f in public/people/*_c.webp; do n=$(basename "$f" _c.webp); [ -s "public/people/$n.glb" ] && [ "public/people/$n.glb" -nt "$W/${n}_raw.glb" ] || npx gltf-transform meshopt "$W/${n}_raw.glb" "public/people/$n.glb" --level medium 2>&1 | grep -iE "error"; done
du -sh public public/*
