#!/bin/zsh
# Bündelt die 3D-Ansicht samt three.js in eine Datei. Nur nötig, wenn quellen/js/ansicht.js geändert wurde.
# Aufruf: zsh quellen/buendle.sh <ordner node_modules mit three und esbuild>
H=${0:A:h}; M=$1
$M/.bin/esbuild $H/js/ansicht.js --bundle --minify --format=esm --alias:three=$M/three/src/Three.js --legal-comments=none --banner:js="/* enthaelt three.js r187, MIT-Lizenz, (c) 2010-2026 three.js authors */" --outfile=$H/../public/js/ansicht.js
