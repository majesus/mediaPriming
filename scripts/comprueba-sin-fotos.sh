#!/bin/sh
# Falla si el repositorio versiona imágenes rasterizadas fuera de assets/primes/ia/ (únicas permitidas: lotes sintéticos)
# o si existe cualquier ruta propias/ versionada. Evita publicar fotografías personales (MP2-01).
cd "$(dirname "$0")/.." || exit 2
malas=$(git ls-files | grep -iE '\.(jpe?g|png|webp|heic|heif|gif|tiff?|bmp|zip)$' | grep -v '^assets/primes/ia/')
propias=$(git ls-files | grep -E '(^|/)propias/')
if [ -n "$malas$propias" ]; then
  echo "Archivos no permitidos (posibles fotografías personales o archivos comprimidos):"
  echo "$malas"; echo "$propias"
  exit 1
fi
echo "Sin fotografías personales versionadas."
