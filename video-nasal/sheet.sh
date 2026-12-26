#!/bin/bash
# hoja de contacto: sheet.sh dir salida columnas
ffmpeg -v error -y -pattern_type glob -i "$1/s_*.jpg" -vf "scale=960:-1,tile=$3" -frames:v 1 "$2"
