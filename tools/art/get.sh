#!/bin/sh
# İnsan modellərinin mənbəyini endirir (Microsoft Rocketbox, MIT). Repoya düşmür, ART_SRC qovluğunda qalır.
D=$(cd "$(dirname "$0")" && pwd); S=${ART_SRC:-/opt/art/src}; U=https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/HEAD
mkdir -p "$S/p" "$S/anim"
while read -r f; do
  n=$(basename "$f"); case "$f" in *Animations*) o="$S/anim/$(echo "$n" | sed 's/\.max\.fbx$/.fbx/')";; *) o="$S/p/$(echo "$f" | cut -d/ -f4)/$n";; esac
  [ -s "$o" ] || { mkdir -p "$(dirname "$o")"; curl -sfL --retry 3 "$U/$f" -o "$o" || echo "Endirilmədi: $f"; }
done < "$D/sources.txt"
