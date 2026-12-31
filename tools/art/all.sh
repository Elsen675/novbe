#!/bin/sh
# npm run art: bütün modelləri, teksturaları və işığı sıfırdan qurur (4 nüvədə təxminən yarım saat)
# Lazımdır: Python 3.13 + pip install bpy==5.3.1 numpy pillow. Oyunu oynamaq üçün bunların heç biri lazım deyil.
set -e
cd "$(dirname "$0")/../.."
python3 tools/art/textures.py
python3 tools/art/strip.py
node tools/art/export.mjs
python3 tools/art/models.py
python3 tools/art/rooms.py shell
sh tools/art/get.sh
python3 tools/art/people.py avatar $(ls "${ART_SRC:-/opt/art/src}/p")
python3 tools/art/people.py anim
python3 tools/art/view.py 24
sh tools/art/pack.sh
sh tools/art/bake.sh 40 soc server ceo reception corridor open
