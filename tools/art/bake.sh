#!/bin/sh
# İşıq: sh tools/art/bake.sh <spp> otaq otaq … (hər otaq ayrıca proses)
S=$1; shift
for r in "$@"; do python3 tools/art/rooms.py env "$r" 128 2>&1 | grep -E "Error|^env|line "; python3 tools/art/rooms.py bake "$r" "$S" 2>&1 | grep -E "Error|orta|^bake|line "; done
python3 tools/art/rooms.py probe 96 2>&1 | grep -E "Error|^probe|line "
